import { randomBytes } from "node:crypto";
import { APP_CONFIG } from "@/lib/config/constants";

const ALPHABET = APP_CONFIG.accessCodeAlphabet;
const CODE_LENGTH = APP_CONFIG.accessCodeLength;

/**
 * Generates an 8-character access code from the unambiguous alphabet
 * using rejection sampling so every character is uniformly distributed.
 */
export function generateAccessCode(): string {
  const result: string[] = [];
  const limit = 256 - (256 % ALPHABET.length);

  while (result.length < CODE_LENGTH) {
    const bytes = randomBytes(CODE_LENGTH * 2);
    for (let i = 0; i < bytes.length && result.length < CODE_LENGTH; i++) {
      const byte = bytes[i]!;
      if (byte < limit) {
        result.push(ALPHABET[byte % ALPHABET.length]!);
      }
    }
  }

  return result.join("");
}

/** Uppercases and strips spaces and hyphens for database lookup. */
export function normalizeAccessCode(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]+/g, "");
}

/** Formats an 8-character code as `XXXX-XXXX` for display. */
export function formatAccessCode(raw: string): string {
  const normalized = normalizeAccessCode(raw);
  if (normalized.length <= 4) {
    return normalized;
  }
  return `${normalized.slice(0, 4)}-${normalized.slice(4, CODE_LENGTH)}`;
}

export type CodeStateInput = {
  sessionStatus: "DRAFT" | "PUBLISHED" | "CLOSED";
  opensAt: Date;
  closesAt: Date;
  maxClaims: number | null;
  claimCount: number;
  disabledAt: Date | null;
} | null;

export type CodeState =
  | "VALID"
  | "CODE_INVALID"
  | "CODE_NOT_OPEN"
  | "CODE_CLOSED"
  | "CODE_FULL";

export function evaluateCodeState(
  record: CodeStateInput,
  now: Date = new Date(),
): CodeState {
  if (!record) {
    return "CODE_INVALID";
  }
  if (record.disabledAt !== null || record.sessionStatus !== "PUBLISHED") {
    return "CODE_INVALID";
  }

  const nowMs = now.getTime();
  if (nowMs < record.opensAt.getTime()) {
    return "CODE_NOT_OPEN";
  }
  if (nowMs > record.closesAt.getTime()) {
    return "CODE_CLOSED";
  }
  if (record.maxClaims !== null && record.claimCount >= record.maxClaims) {
    return "CODE_FULL";
  }

  return "VALID";
}
