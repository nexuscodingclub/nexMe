import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";

// Load .env.local first (Next.js convention), then .env as fallback (Node 22+/24 built-in).
for (const filename of [".env.local", ".env"]) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "pnpm exec tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations require a direct connection; fall back to DATABASE_URL or empty string for `prisma generate`.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
