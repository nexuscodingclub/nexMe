import { handle } from "@/lib/errors/handle";
import { uploadUrlRequestSchema } from "@/lib/validation/templates";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { requestBackgroundUploadUrl } from "@/server/services/template-service";

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const member = await requireMember();
  const input = uploadUrlRequestSchema.parse(await request.json());

  const upload = await requestBackgroundUploadUrl({
    orgId: member.orgId,
    contentType: input.contentType,
  });

  return Response.json(upload);
});
