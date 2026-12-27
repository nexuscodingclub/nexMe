import { z } from "zod";

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export function normalizeLinkedinUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "linkedin.com" && host !== "www.linkedin.com") {
    return null;
  }

  const match = parsed.pathname.match(/^\/in\/([A-Za-z0-9._%-]+)\/?$/);
  if (!match) {
    return null;
  }

  return `https://www.linkedin.com/in/${match[1]}`;
}

export function extractLinkedinHandle(
  linkedinUrl: string | null | undefined,
): string {
  if (!linkedinUrl) {
    return "";
  }
  const normalized = normalizeLinkedinUrl(linkedinUrl);
  if (!normalized) {
    return "";
  }
  return normalized.replace("https://www.", "");
}

const cleanRequiredText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .refine(
      (value) => !CONTROL_CHARS.test(value),
      `${label} cannot contain control characters.`,
    );

export const claimInputSchema = z.object({
  fullName: cleanRequiredText("Name", 2, 60),
  branch: cleanRequiredText("Branch", 1, 40),
  college: cleanRequiredText("College", 1, 80),
  year: z
    .string()
    .trim()
    .max(4, "Year must be at most 4 characters.")
    .refine((v) => !CONTROL_CHARS.test(v), "Invalid characters in year.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  linkedinUrl: z
    .string()
    .trim()
    .optional()
    .superRefine((value, ctx) => {
      if (!value) return;
      if (!normalizeLinkedinUrl(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Use https://www.linkedin.com/in/your-name",
        });
      }
    })
    .transform((v) => (v ? normalizeLinkedinUrl(v) : null)),
});

export type ClaimInput = z.infer<typeof claimInputSchema>;

/** Builds a share caption. Never includes email or access code. */
export function buildShareCaption(input: {
  cardType: "ATTENDING" | "COMPLETION";
  sessionTitle: string;
  organizationName: string;
  speaker?: string;
}): string {
  if (input.cardType === "COMPLETION") {
    return `Completed "${input.sessionTitle}" with ${input.organizationName}${input.speaker ? ` (speaker: ${input.speaker})` : ""}.`;
  }
  return `Attending "${input.sessionTitle}" hosted by ${input.organizationName}${input.speaker ? ` with ${input.speaker}` : ""}.`;
}

/** Builds accessible alt text for the downloaded card image. */
export function buildCardAltText(input: {
  cardType: "ATTENDING" | "COMPLETION";
  fullName: string;
  sessionTitle: string;
  organizationName: string;
  dateLabel: string;
}): string {
  const kind =
    input.cardType === "COMPLETION"
      ? "Completion certificate"
      : "Attending card";
  return `${kind} for ${input.fullName} — ${input.sessionTitle} by ${input.organizationName} on ${input.dateLabel}.`;
}
