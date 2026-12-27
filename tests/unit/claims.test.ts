import { describe, expect, it } from "vitest";
import { isAllowedAvatarUrl } from "@/lib/security/avatar-url";
import {
  buildCardAltText,
  buildShareCaption,
  claimInputSchema,
  extractLinkedinHandle,
} from "@/lib/validation/claims";

describe("claim validation", () => {
  it("normalizes LinkedIn profile URLs and strips query strings", () => {
    const parsed = claimInputSchema.parse({
      fullName: "Asha Rao",
      branch: "CSE",
      college: "SCET Hyderabad",
      year: "2nd",
      linkedinUrl: "https://linkedin.com/in/asha-rao?trk=public_profile",
    });

    expect(parsed.linkedinUrl).toBe("https://www.linkedin.com/in/asha-rao");
    expect(extractLinkedinHandle(parsed.linkedinUrl)).toBe(
      "linkedin.com/in/asha-rao",
    );
  });

  it("rejects non-LinkedIn URLs and control characters in names", () => {
    expect(() =>
      claimInputSchema.parse({
        fullName: "Asha\u0007Rao",
        branch: "CSE",
        college: "SCET",
      }),
    ).toThrow(/control characters/i);

    expect(() =>
      claimInputSchema.parse({
        fullName: "Asha Rao",
        branch: "CSE",
        college: "SCET",
        linkedinUrl: "https://evil.example/in/asha-rao",
      }),
    ).toThrow(/linkedin\.com\/in/i);
  });
});

describe("isAllowedAvatarUrl", () => {
  it("allows only HTTPS LinkedIn media hosts", () => {
    expect(
      isAllowedAvatarUrl("https://media.licdn.com/dms/image/abc/photo.jpg"),
    ).toBe(true);
    expect(
      isAllowedAvatarUrl("https://media-exp1.licdn.com/dms/image/photo.jpg"),
    ).toBe(true);
    expect(
      isAllowedAvatarUrl("http://media.licdn.com/dms/image/abc/photo.jpg"),
    ).toBe(false);
    expect(isAllowedAvatarUrl("https://evil.example/photo.jpg")).toBe(false);
    expect(isAllowedAvatarUrl("https://licdn.com.evil.example/photo.jpg")).toBe(
      false,
    );
  });
});

describe("captions and alt text", () => {
  it("never includes email or access code", () => {
    const caption = buildShareCaption({
      cardType: "COMPLETION",
      sessionTitle: "Build With AI",
      organizationName: "NEXUS",
      speaker: "Ada",
    });
    const alt = buildCardAltText({
      cardType: "COMPLETION",
      fullName: "Asha Rao",
      sessionTitle: "Build With AI",
      organizationName: "NEXUS",
      dateLabel: "27 Dec 2026",
    });

    expect(caption).not.toContain("@");
    expect(caption).not.toMatch(/[A-Z2-9]{4}-[A-Z2-9]{4}/);
    expect(alt).toContain("Asha Rao");
    expect(alt).not.toContain("@");
  });
});
