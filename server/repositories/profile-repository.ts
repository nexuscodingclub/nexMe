import { getDb } from "./db";

export interface SyncProfileInput {
  id: string;
  fullName: string;
  email: string | null;
}

/**
 * Ensures a profile row exists for the signed-in user.
 * Never overwrites fields the user may have edited (branch, college, year, linkedinUrl, or existing fullName).
 */
export async function syncProfileOnSignIn(input: SyncProfileInput) {
  const db = getDb();
  const existing = await db.profile.findUnique({
    where: { id: input.id },
    select: { id: true, fullName: true, email: true },
  });

  if (!existing) {
    return db.profile.create({
      data: {
        id: input.id,
        fullName: input.fullName,
        email: input.email,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
      },
    });
  }

  // Only fill missing email/name from the identity provider; never clobber user-edited values.
  const updates: { fullName?: string; email?: string | null } = {};
  if (!existing.fullName && input.fullName) {
    updates.fullName = input.fullName;
  }
  if (!existing.email && input.email) {
    updates.email = input.email;
  }

  if (Object.keys(updates).length === 0) {
    return existing;
  }

  return db.profile.update({
    where: { id: input.id },
    data: updates,
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  });
}
