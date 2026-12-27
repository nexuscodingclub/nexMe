/** Builds a filesystem-safe PNG filename (no spaces, slashes, or control chars). */
export function makeSafePngFilename(
  sessionTitle: string,
  cardType: "ATTENDING" | "COMPLETION",
  fullName: string,
): string {
  const sanitize = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);

  const sessionSlug = sanitize(sessionTitle) || "session";
  const nameSlug = sanitize(fullName) || "attendee";
  const kind = cardType === "COMPLETION" ? "certificate" : "attending";
  return `${sessionSlug}-${kind}-${nameSlug}.png`;
}

export async function canvasToPngBlob(
  canvas: HTMLCanvasElement,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not export PNG."));
          return;
        }
        resolve(blob);
      },
      "image/png",
      1,
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
