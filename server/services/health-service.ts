import { checkDatabaseConnection } from "@/server/repositories/health-repository";

export async function getHealthStatus(): Promise<{ ok: true }> {
  await checkDatabaseConnection();
  return { ok: true };
}
