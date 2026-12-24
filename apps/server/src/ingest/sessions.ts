import { and, eq, gte, lte, sql } from "drizzle-orm"

import type { Transaction } from "../db/connect.ts"
import { events, sessions } from "../db/schema.ts"

const PAUSE = sql.raw("interval '30 minutes'")

export type Span = { from: Date; to: Date }

export const joined = (spans: Span[]): Span => ({
  from: new Date(Math.min(...spans.map(({ from }) => from.getTime()))),
  to: new Date(Math.max(...spans.map(({ to }) => to.getTime()))),
})

export const lockPerson = (tx: Transaction, projectId: string, id: string) =>
  tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${projectId} ${id}`}, 0))`)

export async function rebuildSessions(
  tx: Transaction,
  projectId: string,
  personId: string,
  changed: Span,
) {
  const touched = await tx
    .delete(sessions)
    .where(
      and(
        eq(sessions.projectId, projectId),
        eq(sessions.personId, personId),
        gte(sessions.endedAt, sql`${changed.from}::timestamptz - ${PAUSE}`),
        lte(sessions.startedAt, sql`${changed.to}::timestamptz + ${PAUSE}`),
      ),
    )
    .returning({ from: sessions.startedAt, to: sessions.endedAt })
  const { from, to } = joined([changed, ...touched])

  await tx.execute(sql`
    with seen as (
      select *, at - seconds * interval '1 second' as began
      from ${events}
      where project_id = ${projectId} and person_id = ${personId} and at between ${from} and ${to}
    ),
    marked as (
      select *, coalesce(
        began - max(at) over (order by at, began rows between unbounded preceding and 1 preceding) > ${PAUSE},
        true
      )::int as starts
      from seen
    ),
    numbered as (
      select *, sum(starts) over (order by at, began) as number from marked
    )
    insert into ${sessions} (
      project_id, person_id, started_at, ended_at, seconds, views, actions, errors,
      pages, entry_page, exit_page,
      identity, traffic, source, campaign, country, browser, os, device, version
    )
    select
      project_id, person_id, min(began), max(at), sum(seconds),
      count(*) filter (where name = 'page_view'),
      count(*) filter (where name not in ('page_view', 'page_leave', 'web_speed', 'request_failed', 'error')),
      count(*) filter (where name = 'error'),
      (array_agg(distinct path))[1:200],
      (array_agg(path order by name = 'page_view' desc, at))[1],
      (array_agg(path order by name = 'page_view' desc, at desc))[1],
      min(identity),
      (array_agg(traffic order by at))[1],
      (array_agg(source order by at))[1],
      (array_agg(campaign order by at))[1],
      (array_agg(country order by at))[1],
      (array_agg(browser order by at))[1],
      (array_agg(os order by at))[1],
      (array_agg(device order by at))[1],
      (array_agg(version order by at))[1]
    from numbered
    group by project_id, person_id, number
  `)
}
