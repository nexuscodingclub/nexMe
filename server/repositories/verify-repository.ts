import { getDb } from "./db";

/**
 * Public verification lookup for completion certificates only.
 * Selects strictly the minimal public fields (never email, photo, branch, or LinkedIn URL).
 */
export async function findCompletionCertificateByVerifyId(verifyId: string) {
  const db = getDb();
  return db.claim.findFirst({
    where: {
      verifyId,
      sessionCard: {
        type: "COMPLETION",
      },
    },
    select: {
      verifyId: true,
      fullName: true,
      revokedAt: true,
      sessionCard: {
        select: {
          session: {
            select: {
              title: true,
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
