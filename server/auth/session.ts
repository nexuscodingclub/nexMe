import { io } from "next/cache";
import { AppError } from "@/lib/errors/app-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  resolveMemberForUser,
  type MemberRole,
} from "@/server/services/member-service";

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  emailVerified: boolean;
  fullName: string;
  avatarUrl: string | null;
}

export interface AuthenticatedMember {
  user: AuthenticatedUser;
  memberId: string;
  orgId: string;
  role: MemberRole;
  email: string;
}

function readDisplayName(
  user: { email?: string | null; user_metadata?: Record<string, unknown> },
): string {
  // Display name only — NEVER used for permissions or authorization.
  const meta = user.user_metadata ?? {};
  const candidates = [meta.full_name, meta.name];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim().slice(0, 60);
    }
  }
  if (user.email) {
    return user.email.split("@")[0]?.slice(0, 60) || "Attendee";
  }
  return "Attendee";
}

function readAvatarUrl(user: {
  user_metadata?: Record<string, unknown>;
}): string | null {
  // Photo URL only — NEVER used for permissions or authorization.
  const meta = user.user_metadata ?? {};
  for (const candidate of [meta.picture, meta.avatar_url]) {
    if (typeof candidate === "string" && candidate.startsWith("https://")) {
      return candidate;
    }
  }
  return null;
}

/**
 * Reads and verifies the current user with Supabase Auth (`getUser()`).
 * Never uses `getSession()` for verification.
 */
export async function getOptionalUser(): Promise<AuthenticatedUser | null> {
  // Must run before createSupabaseServerClient(): GoTrueClient schedules
  // _emitInitialSession() -> __loadSession() -> Date.now() during initialization.
  await io();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  const user = data.user;
  const email = user.email ? user.email.trim().toLowerCase() : null;
  const emailVerified = Boolean(email && user.email_confirmed_at);

  return {
    id: user.id,
    email,
    emailVerified,
    fullName: readDisplayName(user),
    avatarUrl: readAvatarUrl(user),
  };
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getOptionalUser();
  if (!user) {
    throw new AppError("UNAUTHENTICATED", "Sign in to continue.");
  }
  return user;
}

/**
 * Checks that the signed-in user is a listed member of an organisation.
 * Never trusts `user_metadata`.
 */
export async function requireMember(
  requiredRole?: MemberRole,
): Promise<AuthenticatedMember> {
  const user = await requireUser();
  const member = await resolveMemberForUser({
    userId: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
  });

  if (!member) {
    throw new AppError(
      "FORBIDDEN",
      "You do not have access to the admin area.",
    );
  }

  if (requiredRole === "OWNER" && member.role !== "OWNER") {
    throw new AppError(
      "FORBIDDEN",
      "Only an organisation owner can perform this action.",
    );
  }

  return {
    user,
    memberId: member.id,
    orgId: member.orgId,
    role: member.role,
    email: member.email,
  };
}
