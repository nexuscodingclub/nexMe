import QRCode from "qrcode";

/** Ensures document fonts are loaded before drawing onto a canvas. */
export async function loadCardFonts(families: string[]): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) {
    return;
  }

  await Promise.all(
    families.map((family) =>
      document.fonts.load(`700 32px "${family}"`).catch(() => undefined),
    ),
  );
  await document.fonts.ready;
}

/** Loads and decodes an image before canvas export. */
export async function loadDecodedImage(
  src: string,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      try {
        await img.decode();
      } catch {
        // Fallback to onload pixels if decode() rejects on an already-loaded image.
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Generates an offscreen canvas containing a crisp QR code for certificate verification. */
export async function createQrCanvas(
  text: string,
  size: number = 320,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, text, {
    width: size,
    margin: 2,
    color: {
      dark: "#161A2B",
      light: "#FFFFFF",
    },
  });
  return canvas;
}
