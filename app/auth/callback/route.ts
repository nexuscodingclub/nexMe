import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/validation/auth";
import { syncSignedInUserProfile } from "@/server/services/auth-service";

function readProviderName(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): string {
  const meta = user.user_metadata ?? {};
  for (const candidate of [meta.full_name, meta.name]) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim().slice(0, 60);
    }
  }
  if (user.email) {
    return user.email.split("@")[0]?.slice(0, 60) || "Attendee";
  }
  return "Attendee";
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const safeNext = sanitizeRedirectPath(url.searchParams.get("next"), "/");

  if (!code) {
    return NextResponse.redirect(
      new URL("/sign-in?error=missing_code", request.url),
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(
      new URL("/sign-in?error=auth_failed", request.url),
    );
  }

  // Handle missing email or photo gracefully; never block an attendee from signing in.
  await syncSignedInUserProfile({
    id: data.user.id,
    fullName: readProviderName(data.user),
    email: data.user.email ?? null,
  });

  return NextResponse.redirect(new URL(safeNext, request.url));
}
