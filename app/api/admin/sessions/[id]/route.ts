import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { sessionUpdateSchema } from "@/lib/validation/sessions";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import {
  getSessionDetail,
  updateSession,
} from "@/server/services/session-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid session ID.") });

export const GET = handle<{ params: Promise<{ id: string }> }>(
  async (_request, context) => {
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const data = await getSessionDetail(member.orgId, id);
    return Response.json(data);
  },
);

export const PATCH = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const input = sessionUpdateSchema.parse(await request.json());
    const session = await updateSession({
      orgId: member.orgId,
      sessionId: id,
      actorId: member.user.id,
      ...input,
    });
    return Response.json({ session });
  },
);
