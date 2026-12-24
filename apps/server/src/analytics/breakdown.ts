import { sql } from "drizzle-orm"

import { api } from "../context.ts"
import { sessions } from "../db/schema.ts"
import { gathersErrors, type Measured, measures, SMALL_SAMPLE, toMetrics } from "./measure.ts"
import { columns, resolve } from "./scope.ts"

export const breakdown = api.breakdown.handler(async ({ context, input }) => {
  const { db } = context
  const { by, limit } = input
  const { where, about, link } = await resolve(context, input)
  const values = by === "page" ? columns.page : sql`array[${columns[by]}]`
  const isOptional = by === "campaign" || by === "version"

  const [everything, groups] = await Promise.all([
    db.execute<Measured>(sql`select ${measures} from ${sessions} where ${where}`),
    db.execute<Measured & { value: string; groups: number }>(sql`
      select value, ${measures}, (count(*) over ())::int as groups
      from ${sessions} cross join unnest(${values}) as value
      where ${where} ${isOptional ? sql`and value <> ''` : sql``}
      group by value
      order by visitors desc, value
      limit ${limit}
    `),
  ])
  const all = everything.rows[0]

  return {
    ...about,
    link: link(""),
    total: toMetrics(all),
    groups: groups.rows[0]?.groups ?? 0,
    rows: groups.rows.map((row) => {
      const smallSample = (row.visitors ?? 0) < SMALL_SAMPLE
      return {
        value: row.value,
        metrics: toMetrics(row),
        smallSample,
        moreErrors: !smallSample && gathersErrors(row, all),
      }
    }),
  }
})
