/**
 * Shared configuration constants.
 * Avoid scattering magic numbers for limits, sizes, or defaults across the codebase.
 */
export const APP_CONFIG = {
  name: "Session Pass Studio",
  defaultTimezone: "Asia/Kolkata",
  accessCodeLength: 8,
  verifyIdLength: 12,
  accessCodeAlphabet: "ABCDEFGHJKMNPQRSTUVWXYZ23456789",
  claimTicketCookieName: "claim_ticket",
  claimTicketTtlSeconds: 30 * 60,
  rateLimits: {
    failedCodeChecksPerIp: 100,
    failedCodeChecksPerUser: 10,
    claimsAndEditsPerUser: 10,
    verifyViewsPerIp: 120,
    windowSeconds: 10 * 60,
    verifyWindowSeconds: 60,
  },
  maxAvatarBytes: 2_000_000,
  maxBackgroundBytes: 1_000_000,
  maxBackgroundDimensionPx: 4000,
  dbPoolMax: 5,
} as const;
