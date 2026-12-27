import { beforeEach, describe, expect, it, vi } from "vitest";
import * as codeRepo from "@/server/repositories/code-repository";
import * as rateRepo from "@/server/repositories/rate-limit-repository";
import * as sessionRepo from "@/server/repositories/session-repository";
import { checkAccessCode, getCodeForScreen } from "@/server/services/code-service";
import { getSessionDetail } from "@/server/services/session-service";

vi.mock("@/server/repositories/code-repository", () => ({
  createAccessCodeRecord: vi.fn(),
  findAccessCodeByNormalized: vi.fn(),
  findAccessCodeForOrg: vi.fn(),
  updateAccessCodeRecord: vi.fn(),
}));

vi.mock("@/server/repositories/rate-limit-repository", () => ({
  getRateLimitCount: vi.fn(),
  incrementRateLimit: vi.fn(),
}));

vi.mock("@/server/repositories/session-repository", () => ({
  createSessionRecord: vi.fn(),
  findSessionById: vi.fn(),
  findSessionCardForOrg: vi.fn(),
  findUsableTemplateVersion: vi.fn(),
  getOrganizationTimezone: vi.fn(),
  listAvailableTemplates: vi.fn(),
  listSessionsByOrg: vi.fn(),
  updateSessionRecord: vi.fn(),
  upsertSessionCardRecord: vi.fn(),
}));

describe("checkAccessCode rate limiting", () => {
  const now = new Date("2026-12-27T10:00:00Z");

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not increment rate limit for a valid code", async () => {
    vi.mocked(rateRepo.getRateLimitCount).mockResolvedValue(0);
    vi.mocked(codeRepo.findAccessCodeByNormalized).mockResolvedValue({
      id: "code-1",
      code: "ABCD2345",
      opensAt: new Date("2026-12-27T09:00:00Z"),
      closesAt: new Date("2026-12-27T11:00:00Z"),
      maxClaims: 100,
      claimCount: 1,
      disabledAt: null,
      sessionCard: {
        id: "card-1",
        type: "ATTENDING",
        session: {
          id: "sess-1",
          title: "Intro to AI",
          speaker: "Ada",
          venue: "Hall A",
          startsAt: new Date("2026-12-27T09:00:00Z"),
          endsAt: new Date("2026-12-27T11:00:00Z"),
          status: "PUBLISHED",
          organization: { name: "NEXUS", timezone: "Asia/Kolkata" },
        },
      },
    });

    const result = await checkAccessCode({
      rawCode: "abcd-2345",
      ipKey: "ip-hash-1",
      now,
    });
    expect(result.summary.code).toBe("ABCD-2345");
    expect(rateRepo.incrementRateLimit).not.toHaveBeenCalled();
  });

  it("increments rate limit on wrong code and blocks at 100 failures for IP", async () => {
    vi.mocked(rateRepo.getRateLimitCount).mockResolvedValue(0);
    vi.mocked(codeRepo.findAccessCodeByNormalized).mockResolvedValue(null);

    await expect(
      checkAccessCode({ rawCode: "BAD00000", ipKey: "ip-hash-1", now }),
    ).rejects.toMatchObject({ code: "CODE_INVALID" });
    expect(rateRepo.incrementRateLimit).toHaveBeenCalledTimes(1);

    vi.mocked(rateRepo.getRateLimitCount).mockResolvedValue(100);
    await expect(
      checkAccessCode({ rawCode: "BAD00000", ipKey: "ip-hash-1", now }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("uses per-user limit of 10 when signed in", async () => {
    vi.mocked(rateRepo.getRateLimitCount).mockResolvedValue(10);
    await expect(
      checkAccessCode({
        rawCode: "BAD00000",
        ipKey: "ip-hash-1",
        userId: "user-1",
        now,
      }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(rateRepo.getRateLimitCount).toHaveBeenCalledWith(
      "code_fail:user:user-1",
      600,
      now,
    );
  });
});

describe("org isolation", () => {
  it("returns NOT_FOUND when admin of org A requests org B session or code", async () => {
    vi.mocked(sessionRepo.findSessionById).mockResolvedValue(null);
    vi.mocked(sessionRepo.listAvailableTemplates).mockResolvedValue([]);
    vi.mocked(sessionRepo.getOrganizationTimezone).mockResolvedValue(
      "Asia/Kolkata",
    );
    await expect(getSessionDetail("org-a", "sess-org-b")).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );

    vi.mocked(codeRepo.findAccessCodeForOrg).mockResolvedValue(null);
    await expect(getCodeForScreen("org-a", "code-org-b")).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
  });
});
