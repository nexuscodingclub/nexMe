import { handle } from "@/lib/errors/handle";
import { memberDeleteSchema, memberEmailSchema } from "@/lib/validation/auth";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import {
  addMember,
  listMembers,
  removeMember,
} from "@/server/services/member-service";

export const GET = handle(async () => {
  const member = await requireMember("OWNER");
  const members = await listMembers(member.orgId);
  return Response.json({ members });
});

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const member = await requireMember("OWNER");
  const input = memberEmailSchema.parse(await request.json());
  const created = await addMember({
    orgId: member.orgId,
    actorId: member.user.id,
    email: input.email,
    role: input.role,
  });
  return Response.json({ member: created }, { status: 201 });
});

export const DELETE = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const member = await requireMember("OWNER");
  const input = memberDeleteSchema.parse(await request.json());
  await removeMember({
    orgId: member.orgId,
    actorId: member.user.id,
    id: input.id,
  });
  return Response.json({ ok: true });
});
