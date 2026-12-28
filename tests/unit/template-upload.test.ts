import { describe, expect, it } from "vitest";
import { APP_CONFIG } from "@/lib/config/constants";
import { inspectImageBuffer } from "@/lib/security/image-check";

function makePngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes[16] = (width >>> 24) & 0xff;
  bytes[17] = (width >>> 16) & 0xff;
  bytes[18] = (width >>> 8) & 0xff;
  bytes[19] = width & 0xff;
  bytes[20] = (height >>> 24) & 0xff;
  bytes[21] = (height >>> 16) & 0xff;
  bytes[22] = (height >>> 8) & 0xff;
  bytes[23] = height & 0xff;
  return bytes;
}

describe("inspectImageBuffer", () => {
  it("accepts valid PNG headers within size and dimension limits", () => {
    const info = inspectImageBuffer(makePngHeader(1080, 1350));
    expect(info.mimeType).toBe("image/png");
    expect(info.width).toBe(1080);
    expect(info.height).toBe(1350);
  });

  it("rejects SVG and renamed non-image files", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(() => inspectImageBuffer(svg)).toThrow(/PNG, JPEG, and WebP/i);

    const exe = new TextEncoder().encode("MZ-not-a-png-file");
    expect(() => inspectImageBuffer(exe)).toThrow(/PNG, JPEG, and WebP/i);
  });

  it("rejects images over 1 MB or over 4000px", () => {
    const huge = new Uint8Array(APP_CONFIG.maxBackgroundBytes + 1);
    huge.set(makePngHeader(1080, 1350), 0);
    expect(() => inspectImageBuffer(huge)).toThrow(/1 MB/i);

    expect(() => inspectImageBuffer(makePngHeader(4001, 1350))).toThrow(
      /4000/,
    );
  });
});
