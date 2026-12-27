import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { requireMember } from "@/server/auth/session";
import { getSessionClaimsPage } from "@/server/services/admin-claims-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid session ID.") });

export const GET = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const url = new URL(request.url);
    const query = url.searchParams.get("q") ?? undefined;
    const rawPage = Number(url.searchParams.get("page") ?? "1");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

    const data = await getSessionClaimsPage({
      orgId: member.orgId,
      sessionId: id,
      query,
      page,
    });
    return Response.json(data);
  },
);
