import { getDb } from "./db";

export async function getDefaultOrganization() {
  const db = getDb();
  return db.organization.findFirst({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      timezone: true,
    },
  });
}
