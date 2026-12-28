import { checkDatabaseConnection } from "@/server/repositories/health-repository";
import { pruneOldRateLimits } from "@/server/repositories/rate-limit-repository";

export async function getHealthStatus(): Promise<{ ok: true }> {
  await checkDatabaseConnection();
  // Best-effort cleanup of expired rate-limit windows; never fail health checks if this skips.
  await pruneOldRateLimits().catch(() => undefined);
  return { ok: true };
}
