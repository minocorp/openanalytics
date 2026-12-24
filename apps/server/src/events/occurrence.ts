import { and, asc, desc, notInArray, type SQL } from "drizzle-orm"

import type { Db } from "../db/connect.ts"
import { events } from "../db/schema.ts"

type Row = Pick<typeof events.$inferSelect, "at" | "name" | "path" | "properties" | "issueId">

export const toOccurrence = ({ at, name, path, properties, issueId }: Row) => ({
  at: at.toISOString(),
  name,
  path,
  properties,
  error: issueId,
})

export async function occurrences(
  db: Db,
  where: SQL | undefined,
  { limit, order }: { limit: number; order: "oldest" | "latest" },
) {
  const direction = order === "oldest" ? asc : desc
  const rows = await db
    .select({
      at: events.at,
      name: events.name,
      path: events.path,
      properties: events.properties,
      issueId: events.issueId,
    })
    .from(events)
    .where(and(where, notInArray(events.name, ["page_leave", "web_speed"])))
    .orderBy(direction(events.at))
    .limit(limit)
  return rows.map(toOccurrence)
}
