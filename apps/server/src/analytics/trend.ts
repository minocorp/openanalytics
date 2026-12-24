import { type SQL, sql } from "drizzle-orm"

import type { Split } from "@openanalytics/contract"

import { api } from "../context.ts"
import { plusDays } from "../dates.ts"
import { events } from "../db/schema.ts"
import { happened } from "./action.ts"
import { columns, resolve } from "./scope.ts"

const HOUR = 3_600_000
const MOST_VALUES = 5

export const topValues = (source: SQL) => sql`
  select value from ${source} group by value
  order by count(distinct person_id collate "C") desc, value limit ${MOST_VALUES}`

export const trend = api.trend.handler(async ({ context, input }) => {
  const { db } = context
  const { actions, measure, property, unit, by } = input
  const scope = await resolve(context, input)
  const { since, now, days, about, project } = scope

  const position =
    unit === "hour"
      ? sql`floor(extract(epoch from ${events.at} - ${since}) / 3600)::int`
      : sql`((${events.at} at time zone ${project.timeZone})::date - ${about.from}::date) / ${sql.raw(unit === "week" ? "7" : "1")}`
  const amount = property
    ? sql`case when jsonb_typeof(${events.properties} -> ${property}) = 'number'
        then (${events.properties} ->> ${property})::float8 end`
    : sql`null::float8`
  const measured = {
    people: sql`count(distinct person_id collate "C")::int`,
    times: sql`count(*)::int`,
    sum: sql`sum(amount)`,
    average: sql`avg(amount)`,
  }[measure]

  const [start] = (
    await db.execute<{ at: number }>(
      sql`select (extract(epoch from ${since}) * 1000)::float8 as at`,
    )
  ).rows
  const times =
    unit === "hour"
      ? Array.from({ length: Math.floor((now.getTime() - start.at) / HOUR) + 1 }, (_, i) =>
          new Date(start.at + i * HOUR).toISOString(),
        )
      : unit === "week"
        ? Array.from({ length: days.length / 7 }, (_, i) => plusDays(about.from, i * 7))
        : days
  const empty = measure === "people" || measure === "times" ? 0 : null

  async function count(action: string, split?: Split) {
    const { rows } = await db.execute<{
      value: string | null
      rest: boolean
      position: number | null
      result: number | null
    }>(sql`
      with chosen as materialized (
        select ${events.personId} as person_id, ${position} as position, ${amount} as amount,
          ${split ? sql`${columns[split]}` : sql`''`} as value
        from ${scope.happenedIn(happened(action), split !== undefined)}
      ), top as (${split ? topValues(sql`chosen`) : sql`select '' as value`})
      select value, rest, position, ${measured} as result
      from (
        select chosen.person_id, chosen.position, chosen.amount, top.value, top.value is null as rest
        from chosen left join top on top.value = chosen.value
      ) as labelled
      group by grouping sets ((value, rest), (value, rest, position))
    `)
    const totals = rows.filter((row) => row.position === null)
    const values = totals.toSorted(
      (a, b) => Number(a.rest) - Number(b.rest) || (b.result ?? 0) - (a.result ?? 0),
    )
    return values.map(({ value, result }) => {
      const at = new Map(
        rows.filter((row) => row.value === value).map((row) => [row.position, row.result]),
      )
      return { value, total: result, points: times.map((_, i) => at.get(i) ?? empty) }
    })
  }

  const none = { total: empty, points: times.map(() => empty) }
  const series = by
    ? (await count(actions[0], by)).map((one) => ({ action: actions[0], ...one }))
    : await Promise.all(
        actions.map(async (action) => {
          const [one] = await count(action)
          return { action, ...(one ? { total: one.total, points: one.points } : none) }
        }),
      )
  return {
    ...about,
    link: scope.link("/explore/trend", {
      actions: JSON.stringify(actions),
      measure,
      unit,
      ...(property && { property }),
      ...(by && { by }),
    }),
    times,
    series,
  }
})
