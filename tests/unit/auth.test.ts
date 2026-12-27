import { beforeEach, describe, expect, it, vi } from "vitest";
import { isDevLoginAllowed, sanitizeRedirectPath } from "@/lib/validation/auth";
import * as memberRepo from "@/server/repositories/member-repository";
import { removeMember } from "@/server/services/member-service";

vi.mock("@/server/repositories/member-repository", () => ({
  bindMemberByVerifiedEmail: vi.fn(),
  countOrgOwners: vi.fn(),
  createOrgMember: vi.fn(),
  deleteOrgMember: vi.fn(),
  findMemberByUserId: vi.fn(),
  findOrgMemberByEmail: vi.fn(),
  findOrgMemberById: vi.fn(),
  listOrgMembers: vi.fn(),
}));

describe("sanitizeRedirectPath", () => {
  it("allows safe relative paths with query and hash", () => {
    expect(sanitizeRedirectPath("/admin/team?tab=all#top")).toBe(
      "/admin/team?tab=all#top",
    );
  });

  it("rejects external URLs and protocol-relative paths", () => {
    expect(sanitizeRedirectPath("https://evil.example/steal")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example/steal")).toBe("/");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/");
    expect(sanitizeRedirectPath("/ok\r\nSet-Cookie: bad=1")).toBe("/");
  });

  it("falls back when empty", () => {
    expect(sanitizeRedirectPath(undefined, "/admin")).toBe("/admin");
    expect(sanitizeRedirectPath(null, "/admin")).toBe("/admin");
  });
});

describe("isDevLoginAllowed", () => {
  it("allows dev login only when enabled and not in production", () => {
    expect(
      isDevLoginAllowed({ ENABLE_DEV_LOGIN: true, NODE_ENV: "development" }),
    ).toBe(true);
    expect(
      isDevLoginAllowed({ ENABLE_DEV_LOGIN: true, NODE_ENV: "test" }),
    ).toBe(true);
  });

  it("blocks dev login in production even when ENABLE_DEV_LOGIN is true", () => {
    expect(
      isDevLoginAllowed({ ENABLE_DEV_LOGIN: true, NODE_ENV: "production" }),
    ).toBe(false);
    expect(
      isDevLoginAllowed({ ENABLE_DEV_LOGIN: false, NODE_ENV: "development" }),
    ).toBe(false);
  });
});

describe("removeMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("refuses to remove the last owner", async () => {
    vi.mocked(memberRepo.findOrgMemberById).mockResolvedValue({
      id: "m-1",
      orgId: "o-1",
      email: "owner@example.com",
      userId: "u-1",
      role: "OWNER",
      createdAt: new Date(),
    });
    vi.mocked(memberRepo.countOrgOwners).mockResolvedValue(1);

    await expect(
      removeMember({ orgId: "o-1", actorId: "u-1", id: "m-1" }),
    ).rejects.toThrow(/last owner/i);
    expect(memberRepo.deleteOrgMember).not.toHaveBeenCalled();
  });

  it("deletes an admin member cleanly", async () => {
    vi.mocked(memberRepo.findOrgMemberById).mockResolvedValue({
      id: "m-2",
      orgId: "o-1",
      email: "admin@example.com",
      userId: "u-2",
      role: "ADMIN",
      createdAt: new Date(),
    });

    await removeMember({ orgId: "o-1", actorId: "u-1", id: "m-2" });
    expect(memberRepo.deleteOrgMember).toHaveBeenCalledWith({
      orgId: "o-1",
      id: "m-2",
      actorId: "u-1",
    });
  });
});
