import { and, eq, sql } from "drizzle-orm"

import { happened } from "../analytics/action.ts"
import { inSession } from "../analytics/progress.ts"
import { resolve } from "../analytics/scope.ts"
import { api } from "../context.ts"
import { events as table, sessions } from "../db/schema.ts"
import { toOccurrence } from "./occurrence.ts"

export const events = api.events.handler(async ({ context, input }) => {
  const { action, traffic, before, limit } = input
  const { project, since, link, ...scope } = await resolve(context, input)
  const chosen = traffic === "real" ? scope.chosen : undefined
  const { rows } = await context.db.execute<{
    at: string
    name: string
    path: string
    seconds: number
    properties: Record<string, unknown>
    issue_id: number | null
    person_id: string
    identity: string
    country: string
    browser: string
    os: string
    version: string
  }>(sql`
    select ${table}.* from ${table}
    ${chosen ? sql`join ${sessions} on ${inSession} and ${chosen}` : sql``}
    where ${and(
      eq(table.projectId, project.id),
      eq(table.traffic, traffic),
      sql`${table.at} >= ${since}`,
      action === undefined ? undefined : happened(action),
      before === undefined ? undefined : sql`${table.at} < ${before}::timestamptz`,
    )}
    order by ${table.at} desc
    fetch first ${limit} rows with ties
  `)
  return {
    timeZone: project.timeZone,
    link: link("/events", { traffic, ...(action && { action }) }),
    events: rows.map(({ at, issue_id, person_id, identity, ...row }) => ({
      ...toOccurrence({ ...row, at: new Date(at), issueId: issue_id }),
      seconds: row.seconds,
      person: { id: person_id, signedIn: identity === "user" },
      country: row.country,
      browser: row.browser,
      os: row.os,
      version: row.version,
    })),
  }
})
