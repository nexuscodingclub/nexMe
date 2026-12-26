import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Layer boundaries from docs/architecture.md
  {
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/server/repositories",
                "@/server/repositories/*",
                "**/server/repositories",
                "**/server/repositories/*",
                "@prisma/client",
                "@/generated/prisma",
                "@/generated/prisma/*",
              ],
              message:
                "app/ must not query the database directly. Call a service in server/services/ instead.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server", "@/server/*", "**/server/*"],
              message: "features/ must not import from server/.",
            },
            {
              group: ["@/app", "@/app/*", "**/app/*"],
              message: "features/ must not import from app/.",
            },
            {
              group: ["@prisma/client", "@/generated/prisma", "@/generated/prisma/*"],
              message: "features/ must not import Prisma.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["server/services/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next/server", "next/headers", "react", "react-dom"],
              message:
                "server/services/ must not depend on HTTP or React modules.",
            },
            {
              group: ["@/app", "@/app/*", "@/features", "@/features/*"],
              message:
                "server/services/ may only import from server/repositories/ and lib/.",
            },
            {
              group: ["@prisma/client", "@/generated/prisma", "@/generated/prisma/*"],
              message:
                "Only server/repositories/ talks directly to the database.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["server/repositories/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/app",
                "@/app/*",
                "@/features",
                "@/features/*",
                "@/server/services",
                "@/server/services/*",
              ],
              message:
                "server/repositories/ may only import the Prisma client and lib/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/app",
                "@/app/*",
                "@/features",
                "@/features/*",
                "@/server",
                "@/server/*",
                "@prisma/client",
                "@/generated/prisma",
                "@/generated/prisma/*",
              ],
              message: "lib/ must not import from any layer above.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "generated/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
