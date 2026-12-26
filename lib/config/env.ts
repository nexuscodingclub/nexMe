import { z } from "zod";

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

export const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("Must be a valid URL (e.g. https://<project>.supabase.co)"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "Supabase publishable key is required"),
  SUPABASE_SECRET_KEY: z.string().min(1, "Supabase secret key is required"),
  DATABASE_URL: z
    .string()
    .min(1, "Pooled database URL is required")
    .refine(
      (value) =>
        value.startsWith("postgres://") || value.startsWith("postgresql://"),
      "Must start with postgres:// or postgresql://",
    ),
  DIRECT_URL: z
    .string()
    .min(1, "Direct database URL is required for migrations")
    .refine(
      (value) =>
        value.startsWith("postgres://") || value.startsWith("postgresql://"),
      "Must start with postgres:// or postgresql://",
    ),
  APP_URL: z
    .string()
    .url("Must be a valid URL (e.g. http://localhost:3000)"),
  OWNER_EMAIL: z.string().email("Must be a valid email address"),
  COOKIE_SECRET: z
    .string()
    .min(32, "Must be at least 32 characters long"),
  ENABLE_DEV_LOGIN: booleanString,
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Invalid environment configuration. Check your .env.local file:\n${details}`,
    );
  }
  return result.data;
}

let cachedEnv: ServerEnv | null = null;

/**
 * Lazily validates and caches server environment variables on first access.
 * Lazy evaluation prevents `next build` from failing when runtime secrets are absent.
 */
export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv(process.env);
  }
  return cachedEnv;
}
