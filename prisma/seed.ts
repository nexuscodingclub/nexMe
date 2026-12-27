import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { BUILT_IN_TEMPLATES } from "../lib/render/built-in-templates";
import { validateTemplateLayoutForType } from "../lib/validation/template-layout";

for (const filename of [".env.local", ".env"]) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();

  if (!connectionString) {
    throw new Error("DATABASE_URL or DIRECT_URL is required to run seed.");
  }
  if (!ownerEmail) {
    throw new Error("OWNER_EMAIL is required to seed the initial owner.");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const org = await prisma.organization.upsert({
      where: { slug: "default" },
      update: {},
      create: {
        name: "Session Pass Studio",
        slug: "default",
        timezone: "Asia/Kolkata",
      },
    });

    await prisma.orgMember.upsert({
      where: {
        orgId_email: {
          orgId: org.id,
          email: ownerEmail,
        },
      },
      update: { role: "OWNER" },
      create: {
        orgId: org.id,
        email: ownerEmail,
        role: "OWNER",
      },
    });

    const placeholderTemplates = [
      {
        name: "Placeholder Attending (Gradient)",
        type: "ATTENDING" as const,
        width: 1080,
        height: 1350,
        layout: {
          schema: 1,
          width: 1080,
          height: 1350,
          background: {
            kind: "gradient",
            from: "#2F3BB8",
            to: "#101321",
            angle: 135,
          },
          fields: [
            {
              id: "name",
              kind: "text",
              source: "fullName",
              x: 90,
              y: 580,
              w: 900,
              h: 180,
              font: "syne",
              size: 72,
              minSize: 36,
              weight: 700,
              color: "#FFFFFF",
              align: "center",
              maxLines: 2,
            },
          ],
        },
      },
      {
        name: "Placeholder Certificate (Gradient)",
        type: "COMPLETION" as const,
        width: 2000,
        height: 1414,
        layout: {
          schema: 1,
          width: 2000,
          height: 1414,
          background: {
            kind: "gradient",
            from: "#F7F8FA",
            to: "#D8DBE6",
            angle: 160,
          },
          fields: [
            {
              id: "name",
              kind: "text",
              source: "fullName",
              x: 200,
              y: 580,
              w: 1600,
              h: 180,
              font: "playfair",
              size: 96,
              minSize: 44,
              weight: 700,
              color: "#161A2B",
              align: "center",
              maxLines: 2,
            },
          ],
        },
      },
    ];

    const builtInToSeed = [
      ...placeholderTemplates,
      ...BUILT_IN_TEMPLATES.map((tpl) => {
        const validated = validateTemplateLayoutForType(tpl.layout, tpl.type);
        return {
          name: tpl.name,
          type: tpl.type,
          width: validated.width,
          height: validated.height,
          layout: validated,
        };
      }),
    ];

    for (const tpl of builtInToSeed) {
      const existing = await prisma.template.findFirst({
        where: { orgId: null, name: tpl.name, type: tpl.type },
        select: { id: true },
      });

      const templateId = existing
        ? existing.id
        : (
            await prisma.template.create({
              data: {
                orgId: null,
                name: tpl.name,
                type: tpl.type,
              },
              select: { id: true },
            })
          ).id;

      await prisma.templateVersion.upsert({
        where: {
          templateId_version: {
            templateId,
            version: 1,
          },
        },
        update: {},
        create: {
          templateId,
          version: 1,
          layout: tpl.layout,
          width: tpl.width,
          height: tpl.height,
        },
      });
    }

    console.log(
      `Seeded organisation "${org.slug}", initial OWNER member, and ${builtInToSeed.length} built-in templates.`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
