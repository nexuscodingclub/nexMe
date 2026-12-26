import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/lib/config/env";

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  SUPABASE_SECRET_KEY: "sb_secret_example",
  DATABASE_URL: "postgresql://postgres:pass@db.example.com:6543/postgres",
  DIRECT_URL: "postgresql://postgres:pass@db.example.com:5432/postgres",
  APP_URL: "http://localhost:3000",
  OWNER_EMAIL: "owner@example.com",
  COOKIE_SECRET: "a".repeat(32),
  ENABLE_DEV_LOGIN: "false",
  NODE_ENV: "test",
};

describe("parseServerEnv", () => {
  it("parses a complete, valid environment", () => {
    const parsed = parseServerEnv(validEnv);
    expect(parsed.APP_URL).toBe("http://localhost:3000");
    expect(parsed.ENABLE_DEV_LOGIN).toBe(false);
  });

  it("fails with a readable message when a required variable is missing", () => {
    const incomplete = { ...validEnv, DATABASE_URL: undefined };
    expect(() => parseServerEnv(incomplete)).toThrow(/DATABASE_URL/);
    expect(() => parseServerEnv(incomplete)).toThrow(
      /Invalid environment configuration/,
    );
  });

  it("rejects a COOKIE_SECRET shorter than 32 characters", () => {
    const weak = { ...validEnv, COOKIE_SECRET: "too-short" };
    expect(() => parseServerEnv(weak)).toThrow(/COOKIE_SECRET/);
  });
});
