import { and, asc, desc, eq, gte, type SQL, sql } from "drizzle-orm"

import { api, type Context } from "../context.ts"
import { dateIn } from "../dates.ts"
import { events, releases, sessions } from "../db/schema.ts"
import { type Measured, measures, SMALL_SAMPLE, toMetrics } from "./measure.ts"
import { resolve } from "./scope.ts"

async function measure({ db }: Context, where: SQL | undefined, timeZone: string, daily: boolean) {
  const day = sql`to_char(${sessions.startedAt} at time zone ${timeZone}, 'YYYY-MM-DD')`
  const { rows } = await db.execute<Measured & { day: string | null }>(sql`
    select day, ${measures}
    from (select *, ${daily ? day : sql`null`} as day from ${sessions} where ${where}) as chosen
    group by ${daily ? sql`grouping sets ((), (day))` : sql`grouping sets ((day))`}
  `)
  const byDay = new Map(rows.map((row) => [row.day, toMetrics(row)]))
  return { total: byDay.get(null) ?? toMetrics(), byDay }
}

export const overview = api.overview.handler(async ({ context, input }) => {
  const { db } = context
  const scope = await resolve(context, input)
  const { project, days, daysBefore, where, whereBefore, about } = scope
  const ofProject = and(eq(sessions.projectId, project.id), eq(sessions.traffic, "real"))

  const [now, earlier, [first], [last], shipped, [unknown]] = await Promise.all([
    measure(context, where, project.timeZone, input.daily),
    measure(context, whereBefore, project.timeZone, input.daily),
    db
      .select({ at: sessions.startedAt })
      .from(sessions)
      .where(ofProject)
      .orderBy(asc(sessions.startedAt))
      .limit(1),
    db
      .select({ at: events.at })
      .from(events)
      .where(eq(events.projectId, project.id))
      .orderBy(desc(events.at))
      .limit(1),
    db
      .select()
      .from(releases)
      .where(
        and(
          eq(releases.projectId, project.id),
          gte(releases.firstSeenAt, scope.midnight(about.from)),
        ),
      )
      .orderBy(asc(releases.firstSeenAt)),
    db
      .select({ one: sql`1` })
      .from(sessions)
      .where(and(where, eq(sessions.identity, "day")))
      .limit(1),
  ])

  const firstDay = first && dateIn(project.timeZone, first.at)
  const wasCollected = firstDay !== undefined && firstDay <= daysBefore[0]
  const before = wasCollected ? earlier.total : null
  const people = [now.total, ...(before ? [before] : [])].map(({ visitors }) => visitors ?? 0)

  return {
    ...about,
    link: scope.link(""),
    metrics: now.total,
    before,
    smallSample: Math.min(...people) < SMALL_SAMPLE,
    ...(input.daily && {
      daily: days.map((day, i) => ({
        day,
        metrics: now.byDay.get(day) ?? toMetrics(),
        before: wasCollected ? (earlier.byDay.get(daysBefore[i]) ?? toMetrics()) : null,
      })),
    }),
    releases: shipped
      .map(({ version, firstSeenAt }) => ({ version, day: dateIn(project.timeZone, firstSeenAt) }))
      .filter(({ day }) => day !== firstDay),
    recognizesReturning: !unknown,
    lastEventAt: last?.at.toISOString() ?? null,
  }
})
