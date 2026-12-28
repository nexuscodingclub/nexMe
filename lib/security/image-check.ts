import { APP_CONFIG } from "@/lib/config/constants";

export interface InspectedImage {
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  width: number;
  height: number;
  byteLength: number;
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    (((bytes[offset] ?? 0) << 24) |
      ((bytes[offset + 1] ?? 0) << 16) |
      ((bytes[offset + 2] ?? 0) << 8) |
      (bytes[offset + 3] ?? 0)) >>>
    0
  );
}

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] ?? 0) |
    ((bytes[offset + 1] ?? 0) << 8) |
    ((bytes[offset + 2] ?? 0) << 16)
  );
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function parsePng(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return null;
  }
  const width = readUint32BE(bytes, 16);
  const height = readUint32BE(bytes, 20);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function parseJpeg(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1]!;
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      offset += 2;
      continue;
    }
    const segmentLen = readUint16BE(bytes, offset + 2);
    if (segmentLen < 2 || offset + 2 + segmentLen > bytes.length) {
      break;
    }

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof && segmentLen >= 7) {
      const height = readUint16BE(bytes, offset + 5);
      const width = readUint16BE(bytes, offset + 7);
      if (width > 0 && height > 0) {
        return { width, height };
      }
      return null;
    }

    offset += 2 + segmentLen;
  }

  return null;
}

function parseWebp(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 30) return null;
  const ascii = (start: number, len: number) =>
    String.fromCharCode(...bytes.slice(start, start + len));
  if (ascii(0, 4) !== "RIFF" || ascii(8, 4) !== "WEBP") {
    return null;
  }

  const chunk = ascii(12, 4);
  if (chunk === "VP8 " && bytes.length >= 30) {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) {
      return null;
    }
    const width = readUint16LE(bytes, 26) & 0x3fff;
    const height = readUint16LE(bytes, 28) & 0x3fff;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8L" && bytes.length >= 25) {
    if (bytes[20] !== 0x2f) return null;
    const b1 = bytes[21] ?? 0;
    const b2 = bytes[22] ?? 0;
    const b3 = bytes[23] ?? 0;
    const b4 = bytes[24] ?? 0;
    const width = (b1 | ((b2 & 0x3f) << 8)) + 1;
    const height = (((b2 & 0xc0) >> 6) | (b3 << 2) | ((b4 & 0x0f) << 10)) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8X" && bytes.length >= 30) {
    const width = readUint24LE(bytes, 24) + 1;
    const height = readUint24LE(bytes, 27) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  return null;
}

/**
 * Inspects real binary image headers (PNG, JPEG, WebP) and enforces size and
 * dimension limits from docs/security-privacy.md (no SVG, <= 1 MB, <= 4000px).
 */
export function inspectImageBuffer(bytes: Uint8Array): InspectedImage {
  if (bytes.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (bytes.byteLength > APP_CONFIG.maxBackgroundBytes) {
    throw new Error("Background image must be 1 MB or smaller.");
  }

  const maxDim = APP_CONFIG.maxBackgroundDimensionPx;

  const png = parsePng(bytes);
  if (png) {
    if (png.width > maxDim || png.height > maxDim) {
      throw new Error(`Image dimensions must be ${maxDim}×${maxDim}px or smaller.`);
    }
    return { mimeType: "image/png", ...png, byteLength: bytes.byteLength };
  }

  const jpeg = parseJpeg(bytes);
  if (jpeg) {
    if (jpeg.width > maxDim || jpeg.height > maxDim) {
      throw new Error(`Image dimensions must be ${maxDim}×${maxDim}px or smaller.`);
    }
    return { mimeType: "image/jpeg", ...jpeg, byteLength: bytes.byteLength };
  }

  const webp = parseWebp(bytes);
  if (webp) {
    if (webp.width > maxDim || webp.height > maxDim) {
      throw new Error(`Image dimensions must be ${maxDim}×${maxDim}px or smaller.`);
    }
    return { mimeType: "image/webp", ...webp, byteLength: bytes.byteLength };
  }

  throw new Error("Only PNG, JPEG, and WebP images are allowed.");
}
