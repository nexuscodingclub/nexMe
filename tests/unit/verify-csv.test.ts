import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildClaimsCsv, escapeCsvCell } from "@/lib/export/csv";
import * as rateRepo from "@/server/repositories/rate-limit-repository";
import * as verifyRepo from "@/server/repositories/verify-repository";
import { verifyCertificate } from "@/server/services/verify-service";

vi.mock("@/server/repositories/rate-limit-repository", () => ({
  getRateLimitCount: vi.fn(),
  incrementRateLimit: vi.fn(),
}));

vi.mock("@/server/repositories/verify-repository", () => ({
  findCompletionCertificateByVerifyId: vi.fn(),
}));

describe("CSV formula injection and quoting", () => {
  it("neutralises cells starting with =, +, -, @, tab, or CR", () => {
    expect(escapeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@IMPORTXML")).toBe("'@IMPORTXML");
    expect(escapeCsvCell("\tcmd")).toBe("'\tcmd");
  });

  it("quotes commas and double quotes properly", () => {
    expect(escapeCsvCell('Rao, "Asha"')).toBe('"Rao, ""Asha"""');
    const csv = buildClaimsCsv([
      {
        cardType: "COMPLETION",
        fullName: "=1+1",
        branch: "CSE",
        college: "SCET, Hyderabad",
        year: "2nd",
        linkedinUrl: null,
        verifyId: "AB23CD45EF67",
        status: "VALID",
        claimedAt: "27 Dec 2026",
      },
    ]);
    expect(csv).toContain("'=1+1");
    expect(csv).toContain('"SCET, Hyderabad"');
  });
});

describe("verifyCertificate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(rateRepo.getRateLimitCount).mockResolvedValue(0);
  });

  it("returns only minimal public fields and reflects revoked status", async () => {
    vi.mocked(
      verifyRepo.findCompletionCertificateByVerifyId,
    ).mockResolvedValue({
      verifyId: "AB23CD45EF67",
      fullName: "Asha Rao",
      revokedAt: new Date("2026-12-27T12:00:00Z"),
      sessionCard: {
        session: {
          title: "Build With AI",
          startsAt: new Date("2026-12-27T10:00:00Z"),
          organization: {
            name: "NEXUS",
            timezone: "Asia/Kolkata",
          },
        },
      },
    });

    const result = await verifyCertificate({
      verifyId: "ab23cd45ef67",
      ipKey: "ip-1",
    });

    expect(result).toEqual({
      verifyId: "AB23CD45EF67",
      fullName: "Asha Rao",
      sessionTitle: "Build With AI",
      organizationName: "NEXUS",
      dateLabel: expect.any(String),
      revoked: true,
    });
    expect(Object.keys(result!)).not.toContain("email");
    expect(Object.keys(result!)).not.toContain("branch");
    expect(Object.keys(result!)).not.toContain("linkedinUrl");
  });

  it("returns null for unknown or malformed verify IDs", async () => {
    vi.mocked(
      verifyRepo.findCompletionCertificateByVerifyId,
    ).mockResolvedValue(null);
    expect(
      await verifyCertificate({ verifyId: "NOTFOUND1234", ipKey: "ip-1" }),
    ).toBeNull();
    expect(
      await verifyCertificate({ verifyId: "bad-id!", ipKey: "ip-1" }),
    ).toBeNull();
  });
});
