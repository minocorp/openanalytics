import { sql } from "drizzle-orm"

import { api } from "../context.ts"
import { progress } from "./progress.ts"
import { columns, resolve } from "./scope.ts"
import { topValues } from "./trend.ts"

type Row = { everyone: boolean; rest: boolean; value: string | null } & Record<string, unknown>

export const funnel = api.funnel.handler(async ({ context, input }) => {
  const { steps, within, by } = input
  const { project, since, now, chosen, about, link } = await resolve(context, input)
  const done = progress({
    project: project.id,
    steps,
    within,
    since,
    until: sql`${now}`,
    start: chosen,
    value: by && sql`${columns[by]}`,
  })
  const counts = steps.flatMap((_, i) => [
    sql.raw(`count(*) filter (where r${i})::int as people${i}`),
    i
      ? sql.raw(
          `(percentile_cont(0.5) within group (order by t${i}) filter (where r${i}))::float8 as seconds${i}`,
        )
      : sql.raw("null::float8 as seconds0"),
  ])
  const { rows } = await context.db.execute<Row>(sql`
    with done as materialized (${done}),
      top as (${by ? topValues(sql`done`) : sql`select null::text as value where false`})
    select grouping(label) = 1 as everyone, label as value, rest, ${sql.join(counts, sql`, `)}
    from (
      select done.*, top.value as label, top.value is null as rest
      from done left join top on top.value = done.value
    ) as labelled
    group by grouping sets ((), (label, rest))
    order by everyone desc, rest, people0 desc, label
  `)
  const series = rows
    .filter(({ everyone }) => everyone || by)
    .map((row) => ({
      ...(!row.everyone && { value: row.value }),
      people: steps.map((_, i) => Number(row[`people${i}`])),
      seconds: steps.map((_, i) => row[`seconds${i}`] as number | null),
    }))
  return {
    ...about,
    link: link("/explore/funnel", {
      steps: JSON.stringify(steps),
      within: String(within),
      ...(by && { by }),
    }),
    steps,
    series,
  }
})
