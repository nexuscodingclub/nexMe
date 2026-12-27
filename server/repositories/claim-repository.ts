import { generateVerifyId } from "@/lib/codes/verify-id";
import { AppError } from "@/lib/errors/app-error";
import { getDb } from "./db";

export interface ClaimRecordInput {
  accessCodeId: string;
  sessionCardId: string;
  userId: string;
  userEmail: string | null;
  fullName: string;
  branch: string;
  college: string;
  year: string | null;
  linkedinUrl: string | null;
}

const claimSelect = {
  id: true,
  sessionCardId: true,
  userId: true,
  accessCodeId: true,
  templateVersionId: true,
  fullName: true,
  branch: true,
  college: true,
  year: true,
  linkedinUrl: true,
  verifyId: true,
  createdAt: true,
  revokedAt: true,
} as const;

export async function getClaimContextData(input: {
  sessionCardId: string;
  userId: string;
}) {
  const db = getDb();
  const [card, profile, existingClaim] = await Promise.all([
    db.sessionCard.findUnique({
      where: { id: input.sessionCardId },
      select: {
        id: true,
        type: true,
        templateVersionId: true,
        templateVersion: {
          select: {
            id: true,
            layout: true,
            width: true,
            height: true,
          },
        },
        session: {
          select: {
            id: true,
            title: true,
            speaker: true,
            venue: true,
            startsAt: true,
            endsAt: true,
            status: true,
            organization: {
              select: {
                name: true,
                timezone: true,
              },
            },
          },
        },
      },
    }),
    db.profile.findUnique({
      where: { id: input.userId },
      select: {
        fullName: true,
        branch: true,
        college: true,
        year: true,
        linkedinUrl: true,
      },
    }),
    db.claim.findUnique({
      where: {
        sessionCardId_userId: {
          sessionCardId: input.sessionCardId,
          userId: input.userId,
        },
      },
      select: claimSelect,
    }),
  ]);

  return { card, profile, existingClaim };
}

/**
 * Atomic, idempotent claim transaction following docs/data-model.md:
 * 1. If the user already has a claim for this card, return it (refuse if revoked).
 * 2. Require the session to be PUBLISHED.
 * 3. Atomically increment access_codes.claim_count with window & limit predicates.
 * 4. Insert the claim snapshot; on parallel unique (session_card_id, user_id) conflict,
 *    roll back the increment and return the existing claim.
 */
export async function claimCardTransaction(input: ClaimRecordInput) {
  const db = getDb();
  const maxVerifyRetries = 3;

  for (let attempt = 0; attempt < maxVerifyRetries; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        // Ensure a profile row exists (covers dev/test accounts created outside OAuth callback).
        await tx.profile.upsert({
          where: { id: input.userId },
          create: {
            id: input.userId,
            fullName: input.fullName,
            email: input.userEmail,
            branch: input.branch,
            college: input.college,
            year: input.year,
            linkedinUrl: input.linkedinUrl,
          },
          update: {
            branch: input.branch,
            college: input.college,
            year: input.year,
            linkedinUrl: input.linkedinUrl,
          },
        });

        const existing = await tx.claim.findUnique({
          where: {
            sessionCardId_userId: {
              sessionCardId: input.sessionCardId,
              userId: input.userId,
            },
          },
          select: claimSelect,
        });

        if (existing) {
          if (existing.revokedAt) {
            throw new AppError("CLAIM_REVOKED", "This card was revoked.");
          }
          return { claim: existing, created: false };
        }

        const card = await tx.sessionCard.findUnique({
          where: { id: input.sessionCardId },
          select: {
            id: true,
            templateVersionId: true,
            session: { select: { status: true } },
          },
        });

        if (!card || card.session.status !== "PUBLISHED") {
          throw new AppError(
            "CODE_INVALID",
            "That code didn't work. Check it with the speaker.",
          );
        }

        // Exact atomic conditional UPDATE from docs/data-model.md.
        const updatedCount = await tx.$executeRaw`
          UPDATE access_codes
          SET claim_count = claim_count + 1
          WHERE id = ${input.accessCodeId}::uuid
            AND session_card_id = ${input.sessionCardId}::uuid
            AND disabled_at IS NULL
            AND now() BETWEEN opens_at AND closes_at
            AND (max_claims IS NULL OR claim_count < max_claims)
        `;

        if (updatedCount === 0) {
          const codeRow = await tx.accessCode.findUnique({
            where: { id: input.accessCodeId },
            select: {
              disabledAt: true,
              opensAt: true,
              closesAt: true,
              maxClaims: true,
              claimCount: true,
            },
          });

          if (!codeRow || codeRow.disabledAt !== null) {
            throw new AppError(
              "CODE_INVALID",
              "That code didn't work. Check it with the speaker.",
            );
          }

          const nowMs = Date.now();
          if (nowMs < codeRow.opensAt.getTime()) {
            throw new AppError(
              "CODE_NOT_OPEN",
              "This code isn't open yet.",
            );
          }
          if (nowMs > codeRow.closesAt.getTime()) {
            throw new AppError(
              "CODE_CLOSED",
              "This code has closed. Ask your organiser.",
            );
          }
          if (
            codeRow.maxClaims !== null &&
            codeRow.claimCount >= codeRow.maxClaims
          ) {
            throw new AppError(
              "CODE_FULL",
              "All cards for this code are claimed.",
            );
          }
          throw new AppError(
            "CODE_INVALID",
            "That code didn't work. Check it with the speaker.",
          );
        }

        const verifyId = generateVerifyId();
        const created = await tx.claim.create({
          data: {
            sessionCardId: input.sessionCardId,
            userId: input.userId,
            accessCodeId: input.accessCodeId,
            templateVersionId: card.templateVersionId,
            fullName: input.fullName,
            branch: input.branch,
            college: input.college,
            year: input.year,
            linkedinUrl: input.linkedinUrl,
            verifyId,
          },
          select: claimSelect,
        });

        return { claim: created, created: true };
      }, { maxWait: 15_000, timeout: 15_000 });
    } catch (error) {
      const prismaError = error as { code?: string; meta?: { target?: unknown } };
      if (prismaError.code === "P2002") {
        // Check if this was a parallel double-click on (session_card_id, user_id).
        const existingAfterRace = await db.claim.findUnique({
          where: {
            sessionCardId_userId: {
              sessionCardId: input.sessionCardId,
              userId: input.userId,
            },
          },
          select: claimSelect,
        });
        if (existingAfterRace) {
          if (existingAfterRace.revokedAt) {
            throw new AppError("CLAIM_REVOKED", "This card was revoked.");
          }
          return { claim: existingAfterRace, created: false };
        }
        // Otherwise likely a rare verify_id collision; retry.
        if (attempt < maxVerifyRetries - 1) {
          continue;
        }
      }
      throw error;
    }
  }

  throw new AppError("INTERNAL", "Could not complete claim. Please try again.");
}

export async function listClaimsByUser(userId: string) {
  const db = getDb();
  return db.claim.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      ...claimSelect,
      templateVersion: {
        select: {
          layout: true,
          width: true,
          height: true,
        },
      },
      sessionCard: {
        select: {
          type: true,
          session: {
            select: {
              id: true,
              title: true,
              speaker: true,
              venue: true,
              startsAt: true,
              organization: {
                select: {
                  name: true,
                  timezone: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function findClaimForOwner(claimId: string, userId: string) {
  const db = getDb();
  return db.claim.findFirst({
    where: { id: claimId, userId },
    select: {
      ...claimSelect,
      sessionCard: {
        select: {
          type: true,
        },
      },
    },
  });
}

export async function updateAttendingClaimDetails(input: {
  claimId: string;
  userId: string;
  fullName: string;
  branch: string;
  college: string;
  year: string | null;
  linkedinUrl: string | null;
}) {
  const db = getDb();
  return db.claim.update({
    where: { id: input.claimId, userId: input.userId },
    data: {
      fullName: input.fullName,
      branch: input.branch,
      college: input.college,
      year: input.year,
      linkedinUrl: input.linkedinUrl,
    },
    select: claimSelect,
  });
}
