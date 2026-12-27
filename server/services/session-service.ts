import { AppError } from "@/lib/errors/app-error";
import { zonedDateTimeLocalToUtc } from "@/lib/time/timezone";
import {
  createSessionRecord,
  findSessionById,
  findUsableTemplateVersion,
  getOrganizationTimezone,
  listAvailableTemplates,
  listSessionsByOrg,
  updateSessionRecord,
  upsertSessionCardRecord,
} from "@/server/repositories/session-repository";

export type CardType = "ATTENDING" | "COMPLETION";
export type SessionStatus = "DRAFT" | "PUBLISHED" | "CLOSED";

function assertValidRange(start: Date, end: Date, label: string) {
  if (end.getTime() <= start.getTime()) {
    throw new AppError("VALIDATION_FAILED", `${label} end must be after start.`);
  }
}

export async function listSessions(orgId: string) {
  const [sessions, timezone] = await Promise.all([
    listSessionsByOrg(orgId),
    getOrganizationTimezone(orgId),
  ]);
  return { sessions, timezone };
}

export async function getSessionDetail(orgId: string, sessionId: string) {
  const [session, templates, timezone] = await Promise.all([
    findSessionById(orgId, sessionId),
    listAvailableTemplates(orgId),
    getOrganizationTimezone(orgId),
  ]);

  if (!session) {
    throw new AppError("NOT_FOUND", "Session not found.");
  }

  return { session, templates, timezone };
}

export async function createSession(input: {
  orgId: string;
  title: string;
  speaker: string;
  venue: string;
  startsAt: string;
  endsAt: string;
}) {
  const timezone = await getOrganizationTimezone(input.orgId);
  const startsAt = zonedDateTimeLocalToUtc(input.startsAt, timezone);
  const endsAt = zonedDateTimeLocalToUtc(input.endsAt, timezone);
  assertValidRange(startsAt, endsAt, "Session");

  return createSessionRecord({
    orgId: input.orgId,
    title: input.title,
    speaker: input.speaker,
    venue: input.venue,
    startsAt,
    endsAt,
  });
}

export async function updateSession(input: {
  orgId: string;
  sessionId: string;
  actorId: string;
  title?: string;
  speaker?: string;
  venue?: string;
  startsAt?: string;
  endsAt?: string;
  status?: SessionStatus;
}) {
  const existing = await findSessionById(input.orgId, input.sessionId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Session not found.");
  }

  const timezone = await getOrganizationTimezone(input.orgId);
  const nextStart = input.startsAt
    ? zonedDateTimeLocalToUtc(input.startsAt, timezone)
    : existing.startsAt;
  const nextEnd = input.endsAt
    ? zonedDateTimeLocalToUtc(input.endsAt, timezone)
    : existing.endsAt;
  assertValidRange(nextStart, nextEnd, "Session");

  let auditAction: string | undefined;
  if (input.status && input.status !== existing.status) {
    if (input.status === "PUBLISHED") {
      auditAction = "session.published";
    } else if (input.status === "CLOSED") {
      auditAction = "session.closed";
    } else {
      auditAction = "session.updated";
    }
  }

  return updateSessionRecord({
    orgId: input.orgId,
    sessionId: input.sessionId,
    actorId: input.actorId,
    auditAction,
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.speaker !== undefined ? { speaker: input.speaker } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.startsAt !== undefined ? { startsAt: nextStart } : {}),
      ...(input.endsAt !== undefined ? { endsAt: nextEnd } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
  });
}

export async function assignSessionCardTemplate(input: {
  orgId: string;
  sessionId: string;
  type: CardType;
  templateVersionId: string;
}) {
  const session = await findSessionById(input.orgId, input.sessionId);
  if (!session) {
    throw new AppError("NOT_FOUND", "Session not found.");
  }

  const version = await findUsableTemplateVersion(
    input.orgId,
    input.templateVersionId,
    input.type,
  );
  if (!version) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Choose a valid template for this card type.",
    );
  }

  return upsertSessionCardRecord({
    sessionId: input.sessionId,
    type: input.type,
    templateVersionId: version.id,
  });
}
