import { APP_CONFIG } from "@/lib/config/constants";
import { AppError } from "@/lib/errors/app-error";
import { formatInTimezone } from "@/lib/time/timezone";
import type { ClaimInput } from "@/lib/validation/claims";
import {
  claimCardTransaction,
  findClaimForOwner,
  getClaimContextData,
  listClaimsByUser,
  updateAttendingClaimDetails,
} from "@/server/repositories/claim-repository";
import {
  getRateLimitCount,
  incrementRateLimit,
} from "@/server/repositories/rate-limit-repository";

async function enforceClaimRateLimit(userId: string) {
  const windowSeconds = APP_CONFIG.rateLimits.windowSeconds;
  const key = `claim_edit:user:${userId}`;
  const count = await getRateLimitCount(key, windowSeconds);
  if (count >= APP_CONFIG.rateLimits.claimsAndEditsPerUser) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many requests. Wait a few minutes and try again.",
      { retryAfterSeconds: windowSeconds },
    );
  }
  await incrementRateLimit(key, windowSeconds);
}

export async function getClaimContext(input: {
  userId: string;
  fallbackName: string;
  sessionCardId: string;
}) {
  const { card, profile, existingClaim } = await getClaimContextData({
    sessionCardId: input.sessionCardId,
    userId: input.userId,
  });

  if (!card) {
    throw new AppError("TICKET_EXPIRED", "Enter the code again.");
  }

  const session = card.session;
  return {
    card: {
      id: card.id,
      type: card.type,
      layout: card.templateVersion.layout,
      width: card.templateVersion.width,
      height: card.templateVersion.height,
    },
    session: {
      id: session.id,
      title: session.title,
      speaker: session.speaker,
      venue: session.venue,
      organizationName: session.organization.name,
      dateLabel: formatInTimezone(
        session.startsAt,
        session.organization.timezone,
      ),
    },
    defaults: {
      fullName: existingClaim?.fullName ?? profile?.fullName ?? input.fallbackName,
      branch: existingClaim?.branch ?? profile?.branch ?? "",
      college: existingClaim?.college ?? profile?.college ?? "",
      year: existingClaim?.year ?? profile?.year ?? "",
      linkedinUrl: existingClaim?.linkedinUrl ?? profile?.linkedinUrl ?? "",
    },
    existingClaim: existingClaim
      ? {
          id: existingClaim.id,
          fullName: existingClaim.fullName,
          branch: existingClaim.branch,
          college: existingClaim.college,
          year: existingClaim.year,
          linkedinUrl: existingClaim.linkedinUrl,
          verifyId: existingClaim.verifyId,
          revoked: existingClaim.revokedAt !== null,
        }
      : null,
  };
}

export async function claimCard(input: {
  userId: string;
  userEmail: string | null;
  accessCodeId: string;
  sessionCardId: string;
  details: ClaimInput;
}) {
  await enforceClaimRateLimit(input.userId);

  return claimCardTransaction({
    accessCodeId: input.accessCodeId,
    sessionCardId: input.sessionCardId,
    userId: input.userId,
    userEmail: input.userEmail,
    fullName: input.details.fullName,
    branch: input.details.branch,
    college: input.details.college,
    year: input.details.year,
    linkedinUrl: input.details.linkedinUrl,
  });
}

export async function editAttendingClaim(input: {
  claimId: string;
  userId: string;
  details: ClaimInput;
}) {
  await enforceClaimRateLimit(input.userId);

  const existing = await findClaimForOwner(input.claimId, input.userId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Card not found.");
  }
  if (existing.revokedAt) {
    throw new AppError("CLAIM_REVOKED", "This card was revoked.");
  }
  if (existing.sessionCard.type !== "ATTENDING") {
    throw new AppError(
      "FORBIDDEN",
      "Issued completion certificates cannot be edited.",
    );
  }

  return updateAttendingClaimDetails({
    claimId: input.claimId,
    userId: input.userId,
    fullName: input.details.fullName,
    branch: input.details.branch,
    college: input.details.college,
    year: input.details.year,
    linkedinUrl: input.details.linkedinUrl,
  });
}

export async function listMyClaims(userId: string) {
  const rows = await listClaimsByUser(userId);
  return rows.map((row) => ({
    id: row.id,
    cardType: row.sessionCard.type,
    fullName: row.fullName,
    branch: row.branch,
    college: row.college,
    year: row.year,
    linkedinUrl: row.linkedinUrl,
    verifyId: row.verifyId,
    revoked: row.revokedAt !== null,
    createdAt: row.createdAt.toISOString(),
    layout: row.templateVersion.layout,
    session: {
      id: row.sessionCard.session.id,
      title: row.sessionCard.session.title,
      speaker: row.sessionCard.session.speaker,
      venue: row.sessionCard.session.venue,
      organizationName: row.sessionCard.session.organization.name,
      dateLabel: formatInTimezone(
        row.sessionCard.session.startsAt,
        row.sessionCard.session.organization.timezone,
      ),
    },
  }));
}
