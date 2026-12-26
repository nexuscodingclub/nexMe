import { getDb } from "./db";

export async function checkDatabaseConnection(): Promise<void> {
  const db = getDb();
  await db.$queryRaw`SELECT 1`;
}
