import { handle } from "@/lib/errors/handle";
import { sessionCreateSchema } from "@/lib/validation/sessions";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { createSession, listSessions } from "@/server/services/session-service";

export const GET = handle(async () => {
  const member = await requireMember();
  const data = await listSessions(member.orgId);
  return Response.json(data);
});

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const member = await requireMember();
  const input = sessionCreateSchema.parse(await request.json());
  const session = await createSession({
    orgId: member.orgId,
    title: input.title,
    speaker: input.speaker,
    venue: input.venue,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
  });
  return Response.json({ session }, { status: 201 });
});
