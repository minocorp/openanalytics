import { eq, sql } from "drizzle-orm"

import { api } from "../context.ts"
import { events } from "../db/schema.ts"
import { resolve } from "./scope.ts"

type Row = {
  page: string | null
  views: number
  lcp: number | null
  inp: number | null
  cls: number | null
}

const NOTHING = { views: 0, lcp: null, inp: null, cls: null }

export const speed = api.speed.handler(async ({ context, input }) => {
  const { happenedIn, about, link } = await resolve(context, input)
  const { rows } = await context.db.execute<Row>(sql`
    select page,
      count(*) filter (where metric = 'LCP')::int as views,
      percentile_cont(0.75) within group (order by value) filter (where metric = 'LCP') / 1000 as lcp,
      percentile_cont(0.75) within group (order by value) filter (where metric = 'INP') / 1000 as inp,
      percentile_cont(0.75) within group (order by value) filter (where metric = 'CLS') as cls
    from (
      select ${events.path} as page, ${events.properties} ->> 'metric' as metric,
        case when jsonb_typeof(${events.properties} -> 'value') = 'number'
          then (${events.properties} ->> 'value')::float8 end as value
      from ${happenedIn(eq(events.name, "web_speed"))}
    ) as measured
    group by grouping sets ((), (page))
    order by grouping(page) desc, views desc, page
    limit ${input.limit + 1}
  `)
  const [total, ...pages] = rows.map(({ page, ...measured }) => ({ ...measured, page: page ?? "" }))
  const { page: _, ...all } = total ?? { page: "", ...NOTHING }
  return { ...about, link: link("/explore/speed"), total: all, pages }
})
