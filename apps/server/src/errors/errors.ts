import { ORPCError } from "@orpc/server"
import { and, eq, gte, lt, type SQL, sql } from "drizzle-orm"

import type { Frame } from "@openanalytics/contract"

import { allowedToWrite, projectOf } from "../access/access.ts"
import { resolve } from "../analytics/scope.ts"
import { api, type Context } from "../context.ts"
import { DAY } from "../dates.ts"
import { events, issues, sessions } from "../db/schema.ts"
import { occurrences } from "../events/occurrence.ts"

const MOST_BEFORE = 30
const MOST_SHARES = 10

type Issue = typeof issues.$inferSelect
type Count = { times: number; people: number }

const shown = (issue: Issue, { times, people }: Count) => ({
  id: issue.id,
  status: issue.status,
  returned: issue.status === "open" && issue.returnedAt !== null,
  resolvedIn: issue.resolvedIn,
  untrusted: { type: issue.type, message: issue.message },
  location: issue.location,
  times,
  people,
  firstSeen: issue.firstSeenAt.toISOString(),
  lastSeen: issue.lastSeenAt.toISOString(),
  firstVersion: issue.firstVersion,
  lastVersion: issue.lastVersion,
})

async function find({ db }: Context, project: string, id: number) {
  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.projectId, project), eq(issues.id, id)))
  if (!issue) throw new ORPCError("NOT_FOUND", { message: `There is no error ${id}` })
  return issue
}

async function dailyOf(
  { db }: Context,
  { happenedIn, project, about, days }: Awaited<ReturnType<typeof resolve>>,
  ids: number[],
) {
  const day = sql`(${events.at} at time zone ${project.timeZone})::date - ${about.from}::date`
  const { rows } = ids.length
    ? await db.execute<{ issue: number; day: number; times: number }>(sql`
        select ${events.issueId} as issue, ${day} as day, count(*)::int as times
        from ${happenedIn(sql`${events.issueId} = any(${sql.param(ids)}::int[])`)}
        group by 1, 2`)
    : { rows: [] }
  const times = new Map(rows.map((row) => [`${row.issue} ${row.day}`, row.times]))
  return (id: number) => days.map((_, i) => times.get(`${id} ${i}`) ?? 0)
}

export const errors = api.errors.handler(async ({ context, input }) => {
  const { db } = context
  const scope = await resolve(context, input)
  const { rows } = await db.execute<Count & { id: number; total: number }>(sql`
    select id, times, people, (count(*) over ())::int as total
    from (
      select ${events.issueId} as id, count(*)::int as times,
        count(distinct ${events.personId} collate "C")::int as people
      from ${scope.happenedIn(and(eq(events.name, "error"), sql`${events.issueId} is not null`))}
      group by ${events.issueId}
    ) as counted
    where id in (select id from ${issues}
      where ${and(eq(issues.projectId, scope.project.id), eq(issues.status, input.status))})
    order by people desc, times desc, id desc
    limit ${input.limit}
  `)
  const ids = rows.map(({ id }) => id)
  const [found, daily] = await Promise.all([
    db
      .select()
      .from(issues)
      .where(sql`${issues.id} = any(${sql.param(ids)}::int[])`),
    dailyOf(context, scope, ids),
  ])
  const byId = new Map(found.map((issue) => [issue.id, issue]))
  return {
    ...scope.about,
    link: scope.link("/errors", { status: input.status }),
    total: rows[0]?.total ?? 0,
    errors: rows.map((row) => ({ ...shown(byId.get(row.id)!, row), daily: daily(row.id) })),
  }
})

type Stored = {
  type: string
  message: string
  handled: boolean
  mapped: boolean
  frames: Frame[]
}

export const error = api.error.handler(async ({ context, input }) => {
  const { db } = context
  const scope = await resolve(context, input)
  const { project, happenedIn, about } = scope
  const issue = await find(context, project.id, input.error)
  const isThis = eq(events.issueId, issue.id)

  const share = async (column: SQL) => {
    const { rows } = await db.execute<{ value: string; people: number }>(sql`
      select ${column} as value, count(distinct ${events.personId})::int as people
      from ${happenedIn(isThis)}
      group by 1 order by 2 desc, 1 limit ${MOST_SHARES}`)
    return rows
  }
  const [counted, ended, daily, versions, browsers, pages, newest] = await Promise.all([
    db.execute<Count>(sql`
      select count(*)::int as times, count(distinct ${events.personId})::int as people
      from ${happenedIn(isThis)}`),
    db.execute<{ sessions: number; last: number }>(sql`
      select count(*)::int as sessions, count(*) filter (where not exists (
        select 1 from ${events}
        where ${events.projectId} = ${project.id} and ${events.personId} = hit.person_id
          and ${events.at} > hit.last_at and ${events.at} <= hit.ended_at
          and ${events.name} not in ('page_leave', 'web_speed', 'error')
      ))::int as last
      from (
        select ${sessions.personId} as person_id, ${sessions.endedAt} as ended_at,
          max(${events.at}) as last_at
        from ${happenedIn(isThis, true)}
        group by ${sessions.personId}, ${sessions.startedAt}, ${sessions.endedAt}
      ) as hit`),
    dailyOf(context, scope, [issue.id]),
    share(sql`${events.version}`),
    share(sql`${events.browser}`),
    share(sql`${events.path}`),
    db.execute<{ at: string; person_id: string }>(sql`
      select ${events.at} as at, ${events.personId} as person_id
      from ${happenedIn(isThis)} order by ${events.at} desc limit 1`),
  ])

  const latest = async () => {
    if (!newest.rows[0]) return null
    const [event] = await db
      .select()
      .from(events)
      .where(
        and(
          isThis,
          eq(events.personId, newest.rows[0].person_id),
          eq(events.at, new Date(newest.rows[0].at)),
        ),
      )
      .limit(1)
    const {
      frames,
      handled,
      mapped,
      type: _,
      message: __,
      ...sent
    } = event.properties as unknown as Stored
    const before = await occurrences(
      db,
      and(
        eq(events.projectId, project.id),
        eq(events.personId, event.personId),
        lt(events.at, event.at),
        gte(events.at, new Date(event.at.getTime() - DAY / 24)),
      ),
      { limit: MOST_BEFORE, order: "latest" },
    )
    return {
      at: event.at.toISOString(),
      person: { id: event.personId, signedIn: event.identity === "user" },
      path: event.path,
      version: event.version,
      browser: event.browser,
      os: event.os,
      handled,
      mapped,
      frames,
      context: sent as Record<string, unknown>,
      before: before.toReversed(),
    }
  }

  return {
    ...about,
    link: scope.link(`/errors/${issue.id}`),
    ...shown(issue, counted.rows[0]),
    daily: daily(issue.id),
    lastThings: ended.rows[0].last,
    sessions: ended.rows[0].sessions,
    versions,
    browsers,
    pages,
    latest: await latest(),
  }
})

export const updateError = api.updateError.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  const { id } = await find(context, project.id, input.error)
  const isResolved = input.status === "resolved"
  const [changed] = await context.db
    .update(issues)
    .set({
      status: input.status,
      resolvedIn: isResolved ? (input.version ?? null) : null,
      resolvedAt: isResolved ? context.now() : null,
      returnedAt: null,
      alert: null,
    })
    .where(eq(issues.id, id))
    .returning({ id: issues.id, status: issues.status, resolvedIn: issues.resolvedIn })
  return changed
})
