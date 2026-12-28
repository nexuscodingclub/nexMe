import { z } from "zod";
import { APP_CONFIG } from "@/lib/config/constants";
import { templateLayoutSchema } from "@/lib/validation/template-layout";

export const createTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Template name must be at least 2 characters.")
    .max(80, "Template name must be at most 80 characters."),
  type: z.enum(["ATTENDING", "COMPLETION"]),
  width: z.number().int().min(200).max(4000),
  height: z.number().int().min(200).max(4000),
  backgroundPath: z.string().min(1).max(500).optional(),
  rightsConfirmed: z.literal(true, {
    error: "Confirm you have the right to use uploaded artwork and logos.",
  }),
});

export const uploadUrlRequestSchema = z.object({
  contentType: z.enum(["image/png", "image/jpeg", "image/webp"], {
    error: "Only PNG, JPEG, and WebP images are allowed.",
  }),
  size: z
    .number()
    .int()
    .positive()
    .max(
      APP_CONFIG.maxBackgroundBytes,
      "Background image must be 1 MB or smaller.",
    ),
});

export const saveTemplateVersionSchema = z.object({
  layout: templateLayoutSchema,
  rightsConfirmed: z.literal(true).optional(),
});

export const archiveTemplateSchema = z.object({
  archived: z.boolean(),
});
