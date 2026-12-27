import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { requireMember } from "@/server/auth/session";
import { exportSessionClaimsCsv } from "@/server/services/admin-claims-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid session ID.") });

export const GET = handle<{ params: Promise<{ id: string }> }>(
  async (_request, context) => {
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const { csv, filename } = await exportSessionClaimsCsv({
      orgId: member.orgId,
      sessionId: id,
    });

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  },
);
