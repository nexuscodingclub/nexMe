import { handle } from "@/lib/errors/handle";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireUser } from "@/server/auth/session";
import { deleteMyAccountData } from "@/server/services/admin-claims-service";

export const DELETE = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const user = await requireUser();
  await deleteMyAccountData(user.id);

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  return Response.json({ ok: true });
});
