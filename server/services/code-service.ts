import {
  evaluateCodeState,
  formatAccessCode,
  normalizeAccessCode,
} from "@/lib/codes/access-code";
import { APP_CONFIG } from "@/lib/config/constants";
import { AppError } from "@/lib/errors/app-error";
import { formatInTimezone, zonedDateTimeLocalToUtc } from "@/lib/time/timezone";
import {
  createAccessCodeRecord,
  findAccessCodeByNormalized,
  findAccessCodeForOrg,
  updateAccessCodeRecord,
} from "@/server/repositories/code-repository";
import {
  getRateLimitCount,
  incrementRateLimit,
} from "@/server/repositories/rate-limit-repository";
import {
  findSessionCardForOrg,
  getOrganizationTimezone,
} from "@/server/repositories/session-repository";

function assertValidWindow(opensAt: Date, closesAt: Date) {
  if (closesAt.getTime() <= opensAt.getTime()) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Closing time must be after opening time.",
      { fields: { closesAt: ["Must be after opening time."] } },
    );
  }
}

export async function createCodeForCard(input: {
  orgId: string;
  actorId: string;
  sessionId: string;
  type: "ATTENDING" | "COMPLETION";
  opensAt: string;
  closesAt: string;
  maxClaims?: number | null;
}) {
  const card = await findSessionCardForOrg(
    input.orgId,
    input.sessionId,
    input.type,
  );
  if (!card) {
    throw new AppError(
      "NOT_FOUND",
      "Choose a template for this card type before generating a code.",
    );
  }

  const timezone = await getOrganizationTimezone(input.orgId);
  const opensAt = zonedDateTimeLocalToUtc(input.opensAt, timezone);
  const closesAt = zonedDateTimeLocalToUtc(input.closesAt, timezone);
  assertValidWindow(opensAt, closesAt);

  return createAccessCodeRecord({
    orgId: input.orgId,
    actorId: input.actorId,
    sessionCardId: card.id,
    opensAt,
    closesAt,
    maxClaims: input.maxClaims ?? null,
  });
}

export async function getCodeForScreen(orgId: string, codeId: string) {
  const record = await findAccessCodeForOrg(orgId, codeId);
  if (!record) {
    throw new AppError("NOT_FOUND", "Code not found.");
  }
  return record;
}

export async function updateCode(input: {
  orgId: string;
  actorId: string;
  codeId: string;
  opensAt?: string;
  closesAt?: string;
  maxClaims?: number | null;
  disabled?: boolean;
}) {
  const existing = await findAccessCodeForOrg(input.orgId, input.codeId);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Code not found.");
  }

  const timezone = await getOrganizationTimezone(input.orgId);
  const nextOpens = input.opensAt
    ? zonedDateTimeLocalToUtc(input.opensAt, timezone)
    : existing.opensAt;
  const nextCloses = input.closesAt
    ? zonedDateTimeLocalToUtc(input.closesAt, timezone)
    : existing.closesAt;
  assertValidWindow(nextOpens, nextCloses);

  let auditAction = "code.updated";
  if (input.disabled === true) {
    auditAction = "code.disabled";
  } else if (input.disabled === false) {
    auditAction = "code.enabled";
  }

  return updateAccessCodeRecord({
    orgId: input.orgId,
    actorId: input.actorId,
    codeId: input.codeId,
    auditAction,
    data: {
      ...(input.opensAt !== undefined ? { opensAt: nextOpens } : {}),
      ...(input.closesAt !== undefined ? { closesAt: nextCloses } : {}),
      ...(input.maxClaims !== undefined ? { maxClaims: input.maxClaims } : {}),
      ...(input.disabled !== undefined
        ? { disabledAt: input.disabled ? new Date() : null }
        : {}),
    },
  });
}

export async function checkAccessCode(input: {
  rawCode: string;
  ipKey: string;
  userId?: string | null;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const windowSeconds = APP_CONFIG.rateLimits.windowSeconds;
  const rateKey = input.userId
    ? `code_fail:user:${input.userId}`
    : `code_fail:ip:${input.ipKey}`;
  const limit = input.userId
    ? APP_CONFIG.rateLimits.failedCodeChecksPerUser
    : APP_CONFIG.rateLimits.failedCodeChecksPerIp;

  const currentFailures = await getRateLimitCount(rateKey, windowSeconds, now);
  if (currentFailures >= limit) {
    throw new AppError(
      "RATE_LIMITED",
      input.userId
        ? "Too many wrong attempts. Wait a few minutes and try again."
        : "Too many wrong attempts from this network. Sign in with LinkedIn to try again, or wait a few minutes.",
      { retryAfterSeconds: windowSeconds },
    );
  }

  const normalized = normalizeAccessCode(input.rawCode);
  const record = await findAccessCodeByNormalized(normalized);
  const state = evaluateCodeState(
    record
      ? {
          sessionStatus: record.sessionCard.session.status,
          opensAt: record.opensAt,
          closesAt: record.closesAt,
          maxClaims: record.maxClaims,
          claimCount: record.claimCount,
          disabledAt: record.disabledAt,
        }
      : null,
    now,
  );

  if (state !== "VALID" || !record) {
    // Only failed code checks count toward the rate limit.
    await incrementRateLimit(rateKey, windowSeconds, now);

    if (state === "CODE_NOT_OPEN" && record) {
      const tz = record.sessionCard.session.organization.timezone;
      throw new AppError(
        "CODE_NOT_OPEN",
        `This code isn't open yet. It opens at ${formatInTimezone(record.opensAt, tz)}.`,
      );
    }
    if (state === "CODE_CLOSED") {
      throw new AppError(
        "CODE_CLOSED",
        "This code has closed. Ask your organiser.",
      );
    }
    if (state === "CODE_FULL") {
      throw new AppError("CODE_FULL", "All cards for this code are claimed.");
    }
    throw new AppError(
      "CODE_INVALID",
      "That code didn't work. Check it with the speaker.",
    );
  }

  const session = record.sessionCard.session;
  return {
    ticketData: {
      accessCodeId: record.id,
      sessionCardId: record.sessionCard.id,
      sessionId: session.id,
      cardType: record.sessionCard.type,
    },
    summary: {
      code: formatAccessCode(record.code),
      cardType: record.sessionCard.type,
      sessionTitle: session.title,
      speaker: session.speaker,
      venue: session.venue,
      organizationName: session.organization.name,
      dateLabel: formatInTimezone(
        session.startsAt,
        session.organization.timezone,
      ),
    },
  };
}
