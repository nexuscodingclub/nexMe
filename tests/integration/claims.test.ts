import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/server/repositories/db";
import { claimCardTransaction } from "@/server/repositories/claim-repository";

for (const filename of [".env.local", ".env"]) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("parallel claim transaction", () => {
  const createdUserIds: string[] = [];
  let orgId = "";
  let sessionId = "";
  let cardId = "";
  let templateId = "";
  let templateVersionId = "";
  let codeIdLimit10 = "";
  let codeIdSameUser = "";

  beforeAll(async () => {
    const db = getDb();
    const org = await db.organization.create({
      data: {
        name: "Test Parallel Org",
        slug: `test-parallel-${randomUUID().slice(0, 8)}`,
        timezone: "Asia/Kolkata",
      },
    });
    orgId = org.id;

    const template = await db.template.create({
      data: {
        orgId,
        name: "Test Parallel Template",
        type: "ATTENDING",
      },
    });
    templateId = template.id;

    const version = await db.templateVersion.create({
      data: {
        templateId,
        version: 1,
        width: 1080,
        height: 1350,
        layout: {
          schema: 1,
          width: 1080,
          height: 1350,
          background: {
            kind: "gradient",
            from: "#101321",
            to: "#2F3BB8",
            angle: 135,
          },
          fields: [],
        },
      },
    });
    templateVersionId = version.id;

    const session = await db.session.create({
      data: {
        orgId,
        title: "Parallel Stress Session",
        speaker: "Tester",
        venue: "Lab",
        startsAt: new Date(Date.now() - 60_000),
        endsAt: new Date(Date.now() + 60 * 60_000),
        status: "PUBLISHED",
      },
    });
    sessionId = session.id;

    const card = await db.sessionCard.create({
      data: {
        sessionId,
        type: "ATTENDING",
        templateVersionId,
      },
    });
    cardId = card.id;

    const code10 = await db.accessCode.create({
      data: {
        sessionCardId: cardId,
        code: `T${randomUUID().replace(/-/g, "").slice(0, 7).toUpperCase()}`,
        opensAt: new Date(Date.now() - 60_000),
        closesAt: new Date(Date.now() + 60 * 60_000),
        maxClaims: 10,
      },
    });
    codeIdLimit10 = code10.id;

    const codeSame = await db.accessCode.create({
      data: {
        sessionCardId: cardId,
        code: `S${randomUUID().replace(/-/g, "").slice(0, 7).toUpperCase()}`,
        opensAt: new Date(Date.now() - 60_000),
        closesAt: new Date(Date.now() + 60 * 60_000),
        maxClaims: 100,
      },
    });
    codeIdSameUser = codeSame.id;
  }, 30_000);

  afterAll(async () => {
    const db = getDb();
    if (cardId) {
      await db.claim.deleteMany({ where: { sessionCardId: cardId } });
    }
    if (createdUserIds.length > 0) {
      await db.profile.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (orgId) {
      await db.organization.delete({ where: { id: orgId } });
    }
  }, 30_000);

  it("50 parallel claims on a limit of 10 create exactly 10", async () => {
    const db = getDb();
    const userIds = Array.from({ length: 50 }, () => randomUUID());
    createdUserIds.push(...userIds);

    const results = await Promise.allSettled(
      userIds.map((userId, idx) =>
        claimCardTransaction({
          accessCodeId: codeIdLimit10,
          sessionCardId: cardId,
          userId,
          userEmail: null,
          fullName: `Attendee ${idx}`,
          branch: "CSE",
          college: "Test College",
          year: "2nd",
          linkedinUrl: null,
        }),
      ),
    );

    const succeeded = results.filter((r) => r.status === "fulfilled");
    const claimCount = await db.claim.count({
      where: { sessionCardId: cardId, accessCodeId: codeIdLimit10 },
    });
    const codeRow = await db.accessCode.findUnique({
      where: { id: codeIdLimit10 },
      select: { claimCount: true },
    });

    expect(succeeded).toHaveLength(10);
    expect(claimCount).toBe(10);
    expect(codeRow?.claimCount).toBe(10);
  }, 30_000);

  it("same user claiming 20 times in parallel creates exactly 1", async () => {
    const db = getDb();
    const singleUserId = randomUUID();
    createdUserIds.push(singleUserId);

    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        claimCardTransaction({
          accessCodeId: codeIdSameUser,
          sessionCardId: cardId,
          userId: singleUserId,
          userEmail: null,
          fullName: "Repeat Clicker",
          branch: "ECE",
          college: "Test College",
          year: "3rd",
          linkedinUrl: null,
        }),
      ),
    );

    const uniqueIds = new Set(results.map((r) => r.claim.id));
    const claimCount = await db.claim.count({
      where: { sessionCardId: cardId, userId: singleUserId },
    });
    const codeRow = await db.accessCode.findUnique({
      where: { id: codeIdSameUser },
      select: { claimCount: true },
    });

    expect(uniqueIds.size).toBe(1);
    expect(claimCount).toBe(1);
    expect(codeRow?.claimCount).toBe(1);
  }, 30_000);
});
