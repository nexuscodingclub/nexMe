import type {
  Field,
  FontId,
  TemplateLayout,
  TextSource,
} from "@/lib/validation/template-layout";
import { fitTextToBox, getInitials } from "./text-fit";

export interface CardRenderData {
  fullName: string;
  branch?: string;
  college?: string;
  year?: string;
  sessionTitle: string;
  speaker?: string;
  venue?: string;
  date: string;
  organization: string;
  linkedinHandle?: string;
  verifyId?: string;
}

export interface CardRenderAssets {
  backgroundImage?: HTMLImageElement | null;
  photoImage?: HTMLImageElement | null;
  qrCanvas?: HTMLCanvasElement | null;
}

const FONT_STACK: Record<FontId, string> = {
  jakarta:
    '"Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Telugu", system-ui, sans-serif',
  syne:
    '"Syne", "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Telugu", system-ui, sans-serif',
  playfair:
    '"Playfair Display", "Noto Sans Devanagari", "Noto Sans Telugu", Georgia, serif',
  anton:
    '"Anton", "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Telugu", Impact, sans-serif',
};

function resolveTextValue(
  field: Extract<Field, { kind: "text" }>,
  data: CardRenderData,
): string {
  const map: Record<TextSource, string> = {
    static: field.value ?? "",
    fullName: data.fullName,
    branch: data.branch ?? "",
    college: data.college ?? "",
    year: data.year ?? "",
    sessionTitle: data.sessionTitle,
    speaker: data.speaker ?? "",
    venue: data.venue ?? "",
    date: data.date,
    organization: data.organization,
    linkedinHandle: data.linkedinHandle ?? "",
    verifyId: data.verifyId ?? "",
  };

  const value = map[field.source].trim();
  return field.uppercase ? value.toUpperCase() : value;
}

function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  from: string,
  to: string,
  angleDeg: number,
) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const halfLen = (Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad))) / 2;
  const x0 = cx - Math.cos(rad) * halfLen;
  const y0 = cy - Math.sin(rad) * halfLen;
  const x1 = cx + Math.cos(rad) * halfLen;
  const y1 = cy + Math.sin(rad) * halfLen;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, from);
  grad.addColorStop(1, to);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = image.naturalWidth / Math.max(1, image.naturalHeight);
  const boxRatio = w / Math.max(1, h);

  let sx = 0;
  let sy = 0;
  let sw = image.naturalWidth;
  let sh = image.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = image.naturalHeight * boxRatio;
    sx = (image.naturalWidth - sw) / 2;
  } else {
    sh = image.naturalWidth / boxRatio;
    sy = (image.naturalHeight - sh) / 2;
  }

  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function tracePhotoClip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: "circle" | "rounded",
) {
  ctx.beginPath();
  if (shape === "circle") {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else {
    const r = Math.min(w, h) * 0.14;
    ctx.roundRect(x, y, w, h, r);
  }
  ctx.closePath();
}

function drawPhotoField(
  ctx: CanvasRenderingContext2D,
  field: Extract<Field, { kind: "photo" }>,
  data: CardRenderData,
  assets: CardRenderAssets,
) {
  ctx.save();
  tracePhotoClip(ctx, field.x, field.y, field.w, field.h, field.shape);
  ctx.clip();

  if (assets.photoImage && assets.photoImage.naturalWidth > 0) {
    drawCoverImage(ctx, assets.photoImage, field.x, field.y, field.w, field.h);
  } else {
    ctx.fillStyle = "#2F3BB8";
    ctx.fillRect(field.x, field.y, field.w, field.h);
    ctx.fillStyle = "#FFFFFF";
    const fontSize = Math.round(Math.min(field.w, field.h) * 0.36);
    ctx.font = `700 ${fontSize}px ${FONT_STACK.jakarta}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      getInitials(data.fullName),
      field.x + field.w / 2,
      field.y + field.h / 2,
    );
  }
  ctx.restore();

  if (field.ringWidth && field.ringWidth > 0 && field.ringColor) {
    ctx.save();
    tracePhotoClip(ctx, field.x, field.y, field.w, field.h, field.shape);
    ctx.lineWidth = field.ringWidth;
    ctx.strokeStyle = field.ringColor;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTextField(
  ctx: CanvasRenderingContext2D,
  field: Extract<Field, { kind: "text" }>,
  data: CardRenderData,
) {
  const text = resolveTextValue(field, data);
  if (!text) {
    return;
  }

  const fontFamily = FONT_STACK[field.font];
  const fitted = fitTextToBox({
    text,
    maxWidth: field.w,
    size: field.size,
    minSize: field.minSize,
    maxLines: field.maxLines,
    measure: (sample, fontSize) => {
      ctx.font = `${field.weight} ${fontSize}px ${fontFamily}`;
      return ctx.measureText(sample).width;
    },
  });

  if (fitted.lines.length === 0) {
    return;
  }

  ctx.save();
  ctx.font = `${field.weight} ${fitted.fontSize}px ${fontFamily}`;
  ctx.fillStyle = field.color;
  ctx.textBaseline = "top";
  ctx.textAlign = field.align;

  const lineHeight = fitted.fontSize * 1.18;
  const totalHeight = fitted.lines.length * lineHeight;
  const startY = field.y + Math.max(0, (field.h - totalHeight) / 2);

  let anchorX = field.x;
  if (field.align === "center") {
    anchorX = field.x + field.w / 2;
  } else if (field.align === "right") {
    anchorX = field.x + field.w;
  }

  fitted.lines.forEach((line, index) => {
    ctx.fillText(line, anchorX, startY + index * lineHeight);
  });
  ctx.restore();
}

function drawQrField(
  ctx: CanvasRenderingContext2D,
  field: Extract<Field, { kind: "qr" }>,
  assets: CardRenderAssets,
) {
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(field.x, field.y, field.w, field.h);

  if (assets.qrCanvas) {
    ctx.drawImage(assets.qrCanvas, field.x, field.y, field.w, field.h);
  }
  ctx.restore();
}

/**
 * Pure card renderer: same input always produces the exact same drawing.
 * No fetching or side effects inside; callers load fonts/images/QR before calling.
 */
export function renderCard(
  ctx: CanvasRenderingContext2D,
  layout: TemplateLayout,
  data: CardRenderData,
  assets: CardRenderAssets = {},
): void {
  ctx.clearRect(0, 0, layout.width, layout.height);

  if (
    layout.background.kind === "image" &&
    assets.backgroundImage &&
    assets.backgroundImage.naturalWidth > 0
  ) {
    drawCoverImage(
      ctx,
      assets.backgroundImage,
      0,
      0,
      layout.width,
      layout.height,
    );
  } else if (layout.background.kind === "gradient") {
    drawGradientBackground(
      ctx,
      layout.width,
      layout.height,
      layout.background.from,
      layout.background.to,
      layout.background.angle,
    );
  } else {
    drawGradientBackground(
      ctx,
      layout.width,
      layout.height,
      "#161A2B",
      "#2F3BB8",
      135,
    );
  }

  for (const field of layout.fields) {
    if (field.kind === "text") {
      drawTextField(ctx, field, data);
    } else if (field.kind === "photo") {
      drawPhotoField(ctx, field, data, assets);
    } else if (field.kind === "qr") {
      drawQrField(ctx, field, assets);
    }
  }
}
