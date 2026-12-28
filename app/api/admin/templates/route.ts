import { handle } from "@/lib/errors/handle";
import { createTemplateSchema } from "@/lib/validation/templates";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import {
  createCustomTemplate,
  listTemplates,
} from "@/server/services/template-service";

export const GET = handle(async () => {
  const member = await requireMember();
  const templates = await listTemplates(member.orgId);
  return Response.json({ templates });
});

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const member = await requireMember();
  const input = createTemplateSchema.parse(await request.json());

  const created = await createCustomTemplate({
    orgId: member.orgId,
    actorId: member.user.id,
    name: input.name,
    type: input.type,
    width: input.width,
    height: input.height,
    backgroundPath: input.backgroundPath,
  });

  return Response.json(created, { status: 201 });
});
