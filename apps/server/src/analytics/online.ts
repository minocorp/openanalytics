import { and, eq, gte, sql } from "drizzle-orm"

import { projectOf } from "../access/access.ts"
import { api } from "../context.ts"
import { DAY } from "../dates.ts"
import { sessions } from "../db/schema.ts"
import { groupFilter } from "./scope.ts"

const ONLINE = 5 * 60_000

export const online = api.online.handler(async ({ context, input }) => {
  const project = await projectOf(context, input.project)
  const now = context.now().getTime()
  const [{ people }] = await context.db
    .select({ people: sql<number>`count(distinct ${sessions.personId})::int` })
    .from(sessions)
    .where(
      and(
        eq(sessions.projectId, project.id),
        eq(sessions.traffic, "real"),
        await groupFilter(context, project, input.filters),
        gte(sessions.startedAt, new Date(now - DAY)),
        gte(sessions.endedAt, new Date(now - ONLINE)),
      ),
    )
  return { people }
})
