import { handle } from "@/lib/errors/handle";
import { getHealthStatus } from "@/server/services/health-service";

export const GET = handle(async () => {
  const status = await getHealthStatus();
  return Response.json(status);
});
