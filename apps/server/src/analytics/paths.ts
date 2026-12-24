import { notInArray, or, sql } from "drizzle-orm"

import { automatic } from "@openanalytics/contract/ingest"

import { api } from "../context.ts"
import { events, sessions } from "../db/schema.ts"
import { happened } from "./action.ts"
import { resolve } from "./scope.ts"

type Row = {
  side: "total" | "before" | "after"
  action: string | null
  times: number
  people: number
}

export const paths = api.paths.handler(async ({ context, input }) => {
  const { action, limit } = input
  const { happenedIn, about, link } = await resolve(context, input)
  const isStep = or(sql`${events.name} = 'page_view'`, notInArray(events.name, [...automatic]))
  const { rows } = await context.db.execute<Row>(sql`
    with visited as materialized (
      select distinct ${sessions.projectId} as project_id, ${sessions.personId} as person_id,
        ${sessions.startedAt} as started_at, ${sessions.endedAt} as ended_at
      from ${happenedIn(happened(action), true)}
    ),
    steps as (
      select person_id, is_chosen,
        lag(label) over visit as before, lead(label) over visit as after
      from (
        select visited.person_id, visited.started_at, ${events.at} as at, ${events.name} as name,
          case when ${events.name} = 'page_view' then ${events.path} else ${events.name} end as label,
          ${happened(action)} as is_chosen
        from visited join ${events}
          on ${events.projectId} = visited.project_id and ${events.personId} = visited.person_id
          and ${events.at} between visited.started_at and visited.ended_at
        where ${or(isStep, happened(action))}
      ) as seen
      window visit as (partition by person_id, started_at order by at, name = 'page_view' desc, label)
    ),
    chosen as materialized (select * from steps where is_chosen)
    select 'total' as side, null as action, count(*)::int as times,
      count(distinct person_id collate "C")::int as people
    from chosen
    union all
    (select 'before', before, count(*)::int, count(distinct person_id collate "C")::int
      from chosen group by before order by 3 desc, 2 limit ${limit})
    union all
    (select 'after', after, count(*)::int, count(distinct person_id collate "C")::int
      from chosen group by after order by 3 desc, 2 limit ${limit})
  `)
  const on = (wanted: Row["side"]) =>
    rows
      .filter(({ side }) => side === wanted)
      .map(({ action, times, people }) => ({ action, times, people }))
  const [{ times, people }] = on("total")
  return {
    ...about,
    link: link("/explore/paths", { action }),
    times,
    people,
    before: on("before"),
    after: on("after"),
  }
})
