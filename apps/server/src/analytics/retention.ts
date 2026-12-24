import { and, eq, notExists, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { api } from "../context.ts"
import { plusDays } from "../dates.ts"
import { events, sessions } from "../db/schema.ts"
import { happened } from "./action.ts"
import { resolve } from "./scope.ts"

export const retention = api.retention.handler(async ({ context, input }) => {
  const { db } = context
  const { first, back } = input
  const { project, since, now, days, chosen, about, link } = await resolve(context, input)
  const unit = days.length === 7 ? ("day" as const) : ("week" as const)
  const length = unit === "week" ? 7 : 1
  const position = (time: typeof events.at | typeof sessions.startedAt) =>
    sql`((${time} at time zone ${project.timeZone})::date - ${about.from}::date) / ${sql.raw(String(length))}`

  const happenings = (action: string) => sql`
    from ${events}
    where ${and(
      eq(events.projectId, project.id),
      eq(events.traffic, "real"),
      sql`${events.identity} <> 'day'`,
      sql`${events.at} >= ${since} and ${events.at} <= ${now}`,
      happened(action),
    )}`
  const visits = sql`
    from ${sessions}
    where ${and(
      eq(sessions.projectId, project.id),
      eq(sessions.traffic, "real"),
      sql`${sessions.identity} <> 'day'`,
      sql`${sessions.startedAt} >= ${since} and ${sessions.startedAt} <= ${now}`,
    )}`

  const earlierVisit = alias(sessions, "earlier")
  const starters = first
    ? sql`
      select begun.person_id, begun.position
      from (
        select distinct on (person_id) project_id, person_id, at, ${position(events.at)} as position
        ${happenings(first)}
        order by person_id, at
      ) as begun
      where not exists (
        select 1 from ${events}
        where ${events.projectId} = begun.project_id and ${events.personId} = begun.person_id
          and ${events.at} < ${since} and ${events.traffic} = 'real' and ${happened(first)}
      ) ${
        chosen
          ? sql`and exists (
              select 1 from ${sessions}
              where ${sessions.projectId} = begun.project_id and ${sessions.personId} = begun.person_id
                and begun.at between ${sessions.startedAt} and ${sessions.endedAt} and ${chosen}
            )`
          : sql``
      }`
    : sql`
      select ${sessions.personId} as person_id, ${position(sessions.startedAt)} as position
      ${visits} and ${and(
        notExists(
          db
            .select({ one: sql`1` })
            .from(earlierVisit)
            .where(
              and(
                eq(earlierVisit.projectId, sessions.projectId),
                eq(earlierVisit.personId, sessions.personId),
                eq(earlierVisit.traffic, "real"),
                sql`${earlierVisit.startedAt} < ${sessions.startedAt}`,
              ),
            ),
        ),
        chosen,
      )}`
  const returns = back
    ? sql`select distinct person_id, ${position(events.at)} as position ${happenings(back)}`
    : sql`select distinct person_id, ${position(sessions.startedAt)} as position ${visits}`

  const { rows } = await db.execute<{ cohort: number; after: number; people: number }>(sql`
    with starters as materialized (${starters}), returns as (${returns})
    select position as cohort, 0 as after, count(*)::int as people from starters group by position
    union all
    select starters.position, returns.position - starters.position, count(*)::int
    from starters join returns using (person_id)
    where returns.position > starters.position
    group by 1, 2
  `)
  const people = new Map(rows.map((row) => [`${row.cohort} ${row.after}`, row.people]))
  const units = days.length / length
  return {
    ...about,
    link: link("/explore/retention", { ...(first && { first }), ...(back && { back }) }),
    unit,
    cohorts: Array.from({ length: units }, (_, cohort) => ({
      from: plusDays(about.from, cohort * length),
      people: people.get(`${cohort} 0`) ?? 0,
      returned: Array.from({ length: units - 1 - cohort }, (_, i) =>
        cohort + i + 1 === units - 1 ? null : (people.get(`${cohort} ${i + 1}`) ?? 0),
      ),
    })),
  }
})
