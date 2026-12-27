import { describe, expect, it } from "vitest";
import {
  createClaimTicket,
  verifyClaimTicket,
} from "@/server/auth/claim-ticket";

const SECRET = "test-secret-that-is-at-least-32-characters-long";

describe("claim ticket cookie", () => {
  const sample = {
    accessCodeId: "11111111-1111-1111-1111-111111111111",
    sessionCardId: "22222222-2222-2222-2222-222222222222",
    sessionId: "33333333-3333-3333-3333-333333333333",
    cardType: "ATTENDING" as const,
  };

  it("signs and verifies a valid ticket", () => {
    const now = 1_700_000_000;
    const token = createClaimTicket(sample, SECRET, now);
    const verified = verifyClaimTicket(token, SECRET, now + 60);
    expect(verified.accessCodeId).toBe(sample.accessCodeId);
    expect(verified.cardType).toBe("ATTENDING");
  });

  it("rejects a tampered ticket", () => {
    const now = 1_700_000_000;
    const token = createClaimTicket(sample, SECRET, now);
    const [payload, sig] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...sample, cardType: "COMPLETION", exp: now + 1800 }),
    ).toString("base64url");
    expect(() =>
      verifyClaimTicket(`${tamperedPayload}.${sig}`, SECRET, now),
    ).toThrow(/Enter the code again/);
    expect(() =>
      verifyClaimTicket(`${payload}.wrongsig`, SECRET, now),
    ).toThrow(/Enter the code again/);
  });

  it("rejects an expired ticket", () => {
    const now = 1_700_000_000;
    const token = createClaimTicket(sample, SECRET, now);
    expect(() => verifyClaimTicket(token, SECRET, now + 31 * 60)).toThrow(
      /Enter the code again/,
    );
  });
});
