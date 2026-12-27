import { AppError } from "@/lib/errors/app-error";
import { buildClaimsCsv } from "@/lib/export/csv";
import { formatInTimezone } from "@/lib/time/timezone";
import {
  deleteUserProfileAndClaims,
  findClaimForOrg,
  listAllSessionClaimsForCsv,
  listSessionClaimsForOrg,
  setClaimRevokedForOrg,
} from "@/server/repositories/admin-claims-repository";
import {
  findSessionById,
  getOrganizationTimezone,
} from "@/server/repositories/session-repository";

export async function getSessionClaimsPage(input: {
  orgId: string;
  sessionId: string;
  query?: string;
  page?: number;
}) {
  const session = await findSessionById(input.orgId, input.sessionId);
  if (!session) {
    throw new AppError("NOT_FOUND", "Session not found.");
  }

  const [result, timezone] = await Promise.all([
    listSessionClaimsForOrg(input),
    getOrganizationTimezone(input.orgId),
  ]);

  return {
    session: { id: session.id, title: session.title },
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
    claims: result.claims.map((claim) => ({
      id: claim.id,
      cardType: claim.sessionCard.type,
      fullName: claim.fullName,
      branch: claim.branch,
      college: claim.college,
      year: claim.year,
      linkedinUrl: claim.linkedinUrl,
      verifyId: claim.verifyId,
      revoked: claim.revokedAt !== null,
      createdAtLabel: formatInTimezone(claim.createdAt, timezone),
    })),
  };
}

export async function exportSessionClaimsCsv(input: {
  orgId: string;
  sessionId: string;
}) {
  const session = await findSessionById(input.orgId, input.sessionId);
  if (!session) {
    throw new AppError("NOT_FOUND", "Session not found.");
  }

  const [rows, timezone] = await Promise.all([
    listAllSessionClaimsForCsv(input),
    getOrganizationTimezone(input.orgId),
  ]);

  const csv = buildClaimsCsv(
    rows.map((row) => ({
      cardType: row.sessionCard.type,
      fullName: row.fullName,
      branch: row.branch,
      college: row.college,
      year: row.year,
      linkedinUrl: row.linkedinUrl,
      verifyId: row.verifyId,
      status: row.revokedAt ? "REVOKED" : "VALID",
      claimedAt: formatInTimezone(row.createdAt, timezone),
    })),
  );

  const safeSlug =
    session.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "session";

  return {
    csv,
    filename: `${safeSlug}-claims.csv`,
  };
}

export async function updateClaimRevocation(input: {
  orgId: string;
  actorId: string;
  claimId: string;
  revoked: boolean;
}) {
  const existing = await findClaimForOrg(input.orgId, input.claimId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Claim not found.");
  }

  return setClaimRevokedForOrg(input);
}

export async function deleteMyAccountData(userId: string) {
  await deleteUserProfileAndClaims(userId);
}
