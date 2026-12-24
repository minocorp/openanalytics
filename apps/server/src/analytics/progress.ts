import { type SQL, sql } from "drizzle-orm"

import { events, sessions } from "../db/schema.ts"
import { happened } from "./action.ts"

const BEFORE = sql.raw(
  "over (partition by person_id order by at rows between unbounded preceding and 1 preceding)",
)
const name = (letter: string, i: number) => sql.raw(`${letter}${i}`)
const list = (parts: SQL[]) => sql.join(parts, sql`, `)

export const inSession = sql`
  ${sessions.projectId} = ${events.projectId}
  and ${sessions.personId} = ${events.personId}
  and ${events.at} between ${sessions.startedAt} and ${sessions.endedAt}`

export function progress({
  project,
  steps,
  within,
  since,
  until,
  start,
  value,
}: {
  project: string
  steps: string[]
  within: number
  since: SQL
  until: SQL
  start: SQL | undefined
  value?: SQL
}) {
  const needsSession = start ?? value
  const does = steps.map(happened)
  const limit = sql`${within} * interval '1 day'`

  let rows = sql`
    select ${events.personId} as person_id, ${events.at} as at, ${value ?? sql`null::text`} as value,
      ${list(does.map((step, i) => sql`${i || !needsSession ? step : sql`(${step} and ${sessions.personId} is not null)`} as ${name("m", i)}`))}
    from ${events}
    ${needsSession ? sql`left join ${sessions} on ${inSession}${start ? sql` and ${start}` : sql``}` : sql``}
    where ${events.projectId} = ${project} and ${events.traffic} = 'real'
      and ${events.at} >= ${since} and ${events.at} <= ${until}
      and (${sql.join(does, sql` or `)})`
  rows = sql`select *, case when m0 then at end as s0 from (${rows}) as seen`
  for (let i = 1; i < steps.length; i++) {
    const [mark, start, before] = [name("m", i), name("p", i), name("s", i - 1)]
    const valid = sql`${mark} and at - ${start} <= ${limit}`
    rows = sql`
      select *,
        case when ${valid} then ${start} end as ${name("s", i)},
        case when ${valid} then extract(epoch from at - ${name("q", i)})::float8 end as ${name("d", i)}
      from (
        select *, max(${before}) ${BEFORE} as ${start},
          max(case when ${before} is not null then at end) ${BEFORE} as ${name("q", i)}
        from (${rows}) as done
      ) as next`
  }
  return sql`
    select person_id,
      (array_agg(value order by at) filter (where s0 is not null))[1] as value,
      ${list(
        steps.flatMap((_, i) => [
          sql`bool_or(${name("s", i)} is not null) as ${name("r", i)}`,
          ...(i
            ? [
                sql`(array_agg(${name("d", i)} order by at) filter (where ${name("d", i)} is not null))[1] as ${name("t", i)}`,
              ]
            : []),
        ]),
      )}
    from (${rows}) as done
    group by person_id
    having bool_or(s0 is not null)`
}
