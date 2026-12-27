import { z } from "zod";

export const memberEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
  role: z.enum(["ADMIN", "OWNER"]).default("ADMIN"),
});

export const memberDeleteSchema = z.object({
  id: z.string().uuid("Invalid member ID."),
});

export const devLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

/**
 * Allows only relative same-origin redirect paths (e.g. `/admin/team`).
 * Rejects absolute URLs, protocol-relative URLs (`//evil.com`), backslashes, and control characters.
 */
export function sanitizeRedirectPath(
  next: string | null | undefined,
  fallback = "/",
): string {
  if (!next || typeof next !== "string") {
    return fallback;
  }

  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  if (trimmed.includes("\\") || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function isDevLoginAllowed(env: {
  ENABLE_DEV_LOGIN: boolean;
  NODE_ENV: string;
}): boolean {
  return env.ENABLE_DEV_LOGIN === true && env.NODE_ENV !== "production";
}
