import { handle } from "@/lib/errors/handle";
import { requireClaimTicket } from "@/server/auth/claim-ticket";
import { requireUser } from "@/server/auth/session";
import { getClaimContext } from "@/server/services/claim-service";

export const GET = handle(async () => {
  const user = await requireUser();
  const ticket = await requireClaimTicket();
  const context = await getClaimContext({
    userId: user.id,
    fallbackName: user.fullName,
    sessionCardId: ticket.sessionCardId,
  });
  return Response.json(context);
});
