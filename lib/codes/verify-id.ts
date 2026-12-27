import { randomBytes } from "node:crypto";
import { APP_CONFIG } from "@/lib/config/constants";

const ALPHABET = APP_CONFIG.accessCodeAlphabet;
const VERIFY_ID_LENGTH = APP_CONFIG.verifyIdLength;

/** Generates a 12-character random verify ID from the unambiguous alphabet. */
export function generateVerifyId(): string {
  const result: string[] = [];
  const limit = 256 - (256 % ALPHABET.length);

  while (result.length < VERIFY_ID_LENGTH) {
    const bytes = randomBytes(VERIFY_ID_LENGTH * 2);
    for (let i = 0; i < bytes.length && result.length < VERIFY_ID_LENGTH; i++) {
      const byte = bytes[i]!;
      if (byte < limit) {
        result.push(ALPHABET[byte % ALPHABET.length]!);
      }
    }
  }

  return result.join("");
}
