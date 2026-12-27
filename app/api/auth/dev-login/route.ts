import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { handle } from "@/lib/errors/handle";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { devLoginSchema, isDevLoginAllowed } from "@/lib/validation/auth";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { syncSignedInUserProfile } from "@/server/services/auth-service";

export const POST = handle(async (request) => {
  const env = getServerEnv();
  if (!isDevLoginAllowed(env)) {
    throw new AppError("NOT_FOUND", "Not found.");
  }

  assertSameOriginJsonRequest(request);
  const input = devLoginSchema.parse(await request.json());

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error || !data.user) {
    throw new AppError(
      "UNAUTHENTICATED",
      "Email or password didn't work. Check your dev account.",
    );
  }

  const displayName =
    typeof data.user.user_metadata?.full_name === "string" &&
    data.user.user_metadata.full_name.trim().length > 0
      ? data.user.user_metadata.full_name.trim()
      : input.email.split("@")[0] || "Attendee";

  await syncSignedInUserProfile({
    id: data.user.id,
    fullName: displayName,
    email: data.user.email ?? null,
  });

  return Response.json({ ok: true });
});
