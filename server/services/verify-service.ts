import { APP_CONFIG } from "@/lib/config/constants";
import { AppError } from "@/lib/errors/app-error";
import { formatInTimezone } from "@/lib/time/timezone";
import {
  getRateLimitCount,
  incrementRateLimit,
} from "@/server/repositories/rate-limit-repository";
import { findCompletionCertificateByVerifyId } from "@/server/repositories/verify-repository";

export interface PublicCertificateVerification {
  verifyId: string;
  fullName: string;
  sessionTitle: string;
  organizationName: string;
  dateLabel: string;
  revoked: boolean;
}

export async function verifyCertificate(input: {
  verifyId: string;
  ipKey: string;
}): Promise<PublicCertificateVerification | null> {
  const windowSeconds = APP_CONFIG.rateLimits.verifyWindowSeconds;
  const rateKey = `verify:ip:${input.ipKey}`;
  const views = await getRateLimitCount(rateKey, windowSeconds);
  if (views >= APP_CONFIG.rateLimits.verifyViewsPerIp) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many verification checks. Please wait a minute and try again.",
      { retryAfterSeconds: windowSeconds },
    );
  }
  await incrementRateLimit(rateKey, windowSeconds);

  const normalized = input.verifyId.trim().toUpperCase();
  if (!/^[A-Z0-9]{8,24}$/.test(normalized)) {
    return null;
  }

  const record = await findCompletionCertificateByVerifyId(normalized);
  if (!record) {
    return null;
  }

  const session = record.sessionCard.session;
  return {
    verifyId: record.verifyId,
    fullName: record.fullName,
    sessionTitle: session.title,
    organizationName: session.organization.name,
    dateLabel: formatInTimezone(session.startsAt, session.organization.timezone),
    revoked: record.revokedAt !== null,
  };
}
