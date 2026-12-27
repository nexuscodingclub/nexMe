import { z } from "zod";

export const fontIdSchema = z.enum(["jakarta", "syne", "playfair", "anton"]);
export type FontId = z.infer<typeof fontIdSchema>;

export const textSourceSchema = z.enum([
  "static",
  "fullName",
  "branch",
  "college",
  "year",
  "sessionTitle",
  "speaker",
  "venue",
  "date",
  "organization",
  "linkedinHandle",
  "verifyId",
]);
export type TextSource = z.infer<typeof textSourceSchema>;

const boxSchema = z.object({
  id: z.string().min(1).max(64),
  x: z.number().finite(),
  y: z.number().finite(),
  w: z.number().finite().positive(),
  h: z.number().finite().positive(),
});

const textFieldSchema = boxSchema.extend({
  kind: z.literal("text"),
  source: textSourceSchema,
  value: z.string().max(300).optional(),
  font: fontIdSchema,
  size: z.number().finite().positive().max(400),
  minSize: z.number().finite().positive().max(400),
  weight: z.number().int().min(100).max(900),
  color: z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, "Use hex color."),
  align: z.enum(["left", "center", "right"]),
  maxLines: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  uppercase: z.boolean().optional(),
});

const photoFieldSchema = boxSchema.extend({
  kind: z.literal("photo"),
  shape: z.enum(["circle", "rounded"]),
  ringColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, "Use hex color.")
    .optional(),
  ringWidth: z.number().finite().nonnegative().max(40).optional(),
});

const qrFieldSchema = boxSchema.extend({
  kind: z.literal("qr"),
});

export const fieldSchema = z.discriminatedUnion("kind", [
  textFieldSchema,
  photoFieldSchema,
  qrFieldSchema,
]);
export type Field = z.infer<typeof fieldSchema>;

const backgroundSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("image"),
    path: z.string().min(1).max(500),
  }),
  z.object({
    kind: z.literal("gradient"),
    from: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    to: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    angle: z.number().finite(),
  }),
]);

export const templateLayoutSchema = z.object({
  schema: z.literal(1),
  width: z.number().int().min(200).max(4000),
  height: z.number().int().min(200).max(4000),
  background: backgroundSchema,
  fields: z.array(fieldSchema).max(60),
});
export type TemplateLayout = z.infer<typeof templateLayoutSchema>;

const REQUIRED_COMPLETION_SOURCES: TextSource[] = [
  "fullName",
  "sessionTitle",
  "date",
  "verifyId",
];

/**
 * Validates a TemplateLayout and checks completion-certificate requirements
 * from docs/design-system.md (`fullName`, `sessionTitle`, `date`, `verifyId`, and a `qr` field).
 */
export function validateTemplateLayoutForType(
  layout: unknown,
  type: "ATTENDING" | "COMPLETION",
): TemplateLayout {
  const parsed = templateLayoutSchema.parse(layout);

  if (type === "COMPLETION") {
    const textSources = new Set<TextSource>();
    let hasQr = false;

    for (const field of parsed.fields) {
      if (field.kind === "text") {
        textSources.add(field.source);
      } else if (field.kind === "qr") {
        hasQr = true;
      }
    }

    const missing = REQUIRED_COMPLETION_SOURCES.filter(
      (source) => !textSources.has(source),
    );
    if (missing.length > 0) {
      throw new Error(
        `Completion template is missing required text fields: ${missing.join(", ")}.`,
      );
    }
    if (!hasQr) {
      throw new Error("Completion template must include a qr field.");
    }
  }

  return parsed;
}
