import { handle } from "@/lib/errors/handle";
import { requireUser } from "@/server/auth/session";
import { listMyClaims } from "@/server/services/claim-service";

export const GET = handle(async () => {
  const user = await requireUser();
  const claims = await listMyClaims(user.id);
  return Response.json({ claims });
});
