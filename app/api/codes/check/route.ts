import { createHmac } from "node:crypto";
import { getServerEnv } from "@/lib/config/env";
import { handle } from "@/lib/errors/handle";
import { codeCheckSchema } from "@/lib/validation/sessions";
import { createSignedClaimTicketCookie } from "@/server/auth/claim-ticket";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { getOptionalUser } from "@/server/auth/session";
import { checkAccessCode } from "@/server/services/code-service";

function getClientIpKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return createHmac("sha256", getServerEnv().COOKIE_SECRET)
    .update(rawIp)
    .digest("hex")
    .slice(0, 32);
}

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const input = codeCheckSchema.parse(await request.json());
  const user = await getOptionalUser();
  const ipKey = getClientIpKey(request);

  const result = await checkAccessCode({
    rawCode: input.code,
    ipKey,
    userId: user?.id ?? null,
  });

  const cookieHeader = createSignedClaimTicketCookie(result.ticketData);
  return Response.json(
    { summary: result.summary },
    {
      headers: {
        "Set-Cookie": cookieHeader,
      },
    },
  );
});
