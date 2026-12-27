import { getDb } from "./db";

export function getWindowStart(now: Date, windowSeconds: number): Date {
  const windowMs = windowSeconds * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

export async function getRateLimitCount(
  key: string,
  windowSeconds: number,
  now: Date = new Date(),
): Promise<number> {
  const db = getDb();
  const windowStart = getWindowStart(now, windowSeconds);
  const row = await db.rateLimit.findUnique({
    where: {
      key_windowStart: { key, windowStart },
    },
    select: { count: true },
  });
  return row?.count ?? 0;
}

export async function incrementRateLimit(
  key: string,
  windowSeconds: number,
  now: Date = new Date(),
): Promise<number> {
  const db = getDb();
  const windowStart = getWindowStart(now, windowSeconds);

  const row = await db.rateLimit.upsert({
    where: {
      key_windowStart: { key, windowStart },
    },
    create: {
      key,
      windowStart,
      count: 1,
    },
    update: {
      count: { increment: 1 },
    },
    select: { count: true },
  });

  return row.count;
}
