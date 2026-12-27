import { z } from "zod";
import { normalizeAccessCode } from "@/lib/codes/access-code";

export const cardTypeSchema = z.enum(["ATTENDING", "COMPLETION"]);
export const sessionStatusSchema = z.enum(["DRAFT", "PUBLISHED", "CLOSED"]);

const dateTimeInput = z.string().trim().min(1, "Date and time is required.");

export const sessionCreateSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters.").max(120),
    speaker: z.string().trim().min(2, "Speaker name is required.").max(100),
    venue: z.string().trim().min(2, "Venue is required.").max(120),
    startsAt: dateTimeInput,
    endsAt: dateTimeInput,
  });

export const sessionUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  speaker: z.string().trim().min(2).max(100).optional(),
  venue: z.string().trim().min(2).max(120).optional(),
  startsAt: dateTimeInput.optional(),
  endsAt: dateTimeInput.optional(),
  status: sessionStatusSchema.optional(),
});

export const assignCardTemplateSchema = z.object({
  templateVersionId: z.string().uuid("Select a valid template version."),
});

export const codeCreateSchema = z.object({
  opensAt: dateTimeInput,
  closesAt: dateTimeInput,
  maxClaims: z
    .number()
    .int("Claim limit must be a whole number.")
    .positive("Claim limit must be at least 1.")
    .nullable()
    .optional(),
});

export const codeUpdateSchema = z.object({
  opensAt: dateTimeInput.optional(),
  closesAt: dateTimeInput.optional(),
  maxClaims: z
    .number()
    .int("Claim limit must be a whole number.")
    .positive("Claim limit must be at least 1.")
    .nullable()
    .optional(),
  disabled: z.boolean().optional(),
});

export const codeCheckSchema = z.object({
  code: z
    .string()
    .trim()
    .transform(normalizeAccessCode)
    .refine(
      (value) => value.length > 0 && value.length <= 16,
      "Enter your 8-character code.",
    ),
});
