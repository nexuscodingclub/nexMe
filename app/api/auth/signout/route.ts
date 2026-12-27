import { handle } from "@/lib/errors/handle";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return Response.json({ ok: true });
});
