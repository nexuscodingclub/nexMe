import { describe, expect, it } from "vitest";
import {
  evaluateCodeState,
  formatAccessCode,
  generateAccessCode,
  normalizeAccessCode,
} from "@/lib/codes/access-code";
import { APP_CONFIG } from "@/lib/config/constants";
import {
  utcToZonedDateTimeLocal,
  zonedDateTimeLocalToUtc,
} from "@/lib/time/timezone";

describe("access codes", () => {
  it("generates 8-character codes from the configured alphabet", () => {
    const code = generateAccessCode();
    expect(code).toHaveLength(APP_CONFIG.accessCodeLength);
    for (const ch of code) {
      expect(APP_CONFIG.accessCodeAlphabet).toContain(ch);
    }
  });

  it("normalizes lowercase, spaces, and hyphens", () => {
    expect(normalizeAccessCode("ab cd-ef23")).toBe("ABCDEF23");
    expect(normalizeAccessCode("  k9m2 p4q7  ")).toBe("K9M2P4Q7");
    expect(formatAccessCode("abcdef23")).toBe("ABCD-EF23");
  });

  it("evaluates every code state correctly", () => {
    const now = new Date("2026-12-27T10:00:00Z");
    const openBase = {
      sessionStatus: "PUBLISHED" as const,
      opensAt: new Date("2026-12-27T09:00:00Z"),
      closesAt: new Date("2026-12-27T11:00:00Z"),
      maxClaims: 10,
      claimCount: 5,
      disabledAt: null,
    };

    expect(evaluateCodeState(openBase, now)).toBe("VALID");
    expect(evaluateCodeState(null, now)).toBe("CODE_INVALID");
    expect(evaluateCodeState({ ...openBase, disabledAt: now }, now)).toBe(
      "CODE_INVALID",
    );
    expect(evaluateCodeState({ ...openBase, sessionStatus: "DRAFT" }, now)).toBe(
      "CODE_INVALID",
    );
    expect(evaluateCodeState({ ...openBase, sessionStatus: "CLOSED" }, now)).toBe(
      "CODE_INVALID",
    );
    expect(
      evaluateCodeState(
        { ...openBase, opensAt: new Date("2026-12-27T10:30:00Z") },
        now,
      ),
    ).toBe("CODE_NOT_OPEN");
    expect(
      evaluateCodeState(
        { ...openBase, closesAt: new Date("2026-12-27T09:30:00Z") },
        now,
      ),
    ).toBe("CODE_CLOSED");
    expect(evaluateCodeState({ ...openBase, claimCount: 10 }, now)).toBe(
      "CODE_FULL",
    );
  });
});

describe("timezone helpers", () => {
  it("converts Asia/Kolkata datetime-local to UTC and back", () => {
    const utc = zonedDateTimeLocalToUtc("2026-12-27T15:30", "Asia/Kolkata");
    expect(utc.toISOString()).toBe("2026-12-27T10:00:00.000Z");
    expect(utcToZonedDateTimeLocal(utc, "Asia/Kolkata")).toBe(
      "2026-12-27T15:30",
    );
  });
});
