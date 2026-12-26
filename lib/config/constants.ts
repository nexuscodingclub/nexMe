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
  claimTicketTtlSeconds: 30 * 60,
  maxBackgroundBytes: 1_000_000,
  maxBackgroundDimensionPx: 4000,
  dbPoolMax: 5,
} as const;
