import { ORPCError } from "@orpc/server"
import { and, eq, exists, notExists, type SQL, sql } from "drizzle-orm"

import type { Filters, Property, Scope, Selection } from "@openanalytics/contract"

import { projectOf } from "../access/access.ts"
import type { Context } from "../context.ts"
import { dateIn, DAY, plusDays } from "../dates.ts"
import { events, groups, people, sessions } from "../db/schema.ts"
import { inSession, progress } from "./progress.ts"

export const columns = {
  page: sessions.pages,
  entry_page: sessions.entryPage,
  exit_page: sessions.exitPage,
  source: sessions.source,
  campaign: sessions.campaign,
  country: sessions.country,
  browser: sessions.browser,
  os: sessions.os,
  device: sessions.device,
  version: sessions.version,
} satisfies Record<Property, unknown>

const matching = ({ page, ...filters }: Omit<Filters, "group">) =>
  and(
    page === undefined ? undefined : sql`${page} = any(${sessions.pages})`,
    ...Object.entries(filters).map(([property, value]) =>
      eq(columns[property as Exclude<Property, "page">], value),
    ),
  )

type Chosen = Pick<Scope, "period" | "filters">

function during(context: Context, timeZone: string, period: Chosen["period"]) {
  const length = Number.parseInt(period, 10)
  const now = context.now()
  const to = dateIn(timeZone, now)
  const from = plusDays(to, 1 - length)
  const midnight = (date: string) => sql`(${date}::timestamp at time zone ${timeZone})`
  return { length, now, to, from, midnight, since: midnight(from) }
}

export function peopleOf(
  context: Context,
  project: { id: string; timeZone: string },
  {
    period,
    filters,
    did,
    stopped,
    within,
    away,
    properties,
  }: Omit<Selection, "filters"> & { filters: SQL | undefined },
) {
  const { db } = context
  const { now, since } = during(context, project.timeZone, period)
  const ofPerson = sql`chosen.person_id`
  const start = did.length
    ? sql`select person_id from (${progress({
        project: project.id,
        steps: did,
        within,
        since,
        until: sql`${now}`,
        start: filters,
      })}) as done where ${sql.raw(
        stopped && did.length > 1
          ? `r${did.length - 2} and not r${did.length - 1}`
          : `r${did.length - 1}`,
      )}`
    : sql`select ${sessions.personId} as person_id from ${sessions}
        where ${and(eq(sessions.projectId, project.id), eq(sessions.traffic, "real"), filters)}
          and ${sessions.startedAt} >= ${since} and ${sessions.startedAt} <= ${now}
        group by ${sessions.personId}`
  const isAway =
    away === undefined
      ? undefined
      : notExists(
          db
            .select({ one: sql`1` })
            .from(sessions)
            .where(
              and(
                eq(sessions.projectId, project.id),
                eq(sessions.personId, ofPerson),
                sql`${sessions.endedAt} >= ${new Date(now.getTime() - away * DAY)}`,
              ),
            ),
        )
  const has = Object.entries(properties)
  const isKnown = has.length
    ? exists(
        db
          .select({ one: sql`1` })
          .from(people)
          .where(
            and(
              eq(people.projectId, project.id),
              eq(people.id, ofPerson),
              ...has.map(([key, value]) => sql`${people.properties} ->> ${key} = ${value}`),
            ),
          ),
      )
    : undefined
  const rest = and(isAway, isKnown)
  return rest ? sql`select person_id from (${start}) as chosen where ${rest}` : start
}

export async function groupFilter(
  context: Context,
  project: { id: string; timeZone: string },
  { group: id, ...filters }: Filters,
) {
  if (id === undefined) return matching(filters)
  const [group] = await context.db
    .select()
    .from(groups)
    .where(and(eq(groups.projectId, project.id), eq(groups.id, id)))
  if (!group) throw new ORPCError("NOT_FOUND", { message: `There is no group "${id}"` })
  const { filters: own, ...selection } = group.selection
  const members = peopleOf(context, project, { ...selection, filters: matching(own) })
  return and(
    matching(filters),
    sql`${sessions.personId} in (
      with members as materialized (${members}) select person_id from members
    )`,
  )
}

export async function resolve(
  context: Context,
  { project: id, period, filters }: Chosen & { project: string },
) {
  const project = await projectOf(context, id)
  const { timeZone } = project
  const { length, now, to, from, midnight, since } = during(context, timeZone, period)
  const chosen = await groupFilter(context, project, filters)
  const matches = and(eq(sessions.projectId, project.id), eq(sessions.traffic, "real"), chosen)
  const started = (since: SQL, until: SQL) =>
    sql`${sessions.startedAt} >= ${since} and ${sessions.startedAt} <= ${until}`

  const search = new URLSearchParams({ period, filters: JSON.stringify(filters) })
  return {
    project,
    from,
    now,
    since,
    midnight,
    chosen,
    days: Array.from({ length }, (_, i) => plusDays(from, i)),
    daysBefore: Array.from({ length }, (_, i) => plusDays(from, i - length)),
    where: and(matches, started(since, sql`${now}`)),
    whereBefore: and(
      matches,
      started(midnight(plusDays(from, -length)), sql`${new Date(now.getTime() - length * DAY)}`),
    ),
    happenedIn: (condition: SQL | undefined, needsSession = false) => sql`
      ${events} ${
        chosen || needsSession
          ? sql`join ${sessions} on ${inSession} and ${and(sql`${sessions.startedAt} >= ${since} - interval '3 days'`, chosen)}`
          : sql``
      }
      where ${and(
        eq(events.projectId, project.id),
        eq(events.traffic, "real"),
        sql`${events.at} >= ${since} and ${events.at} <= ${now}`,
        condition,
      )}`,
    link: (page: string, more: Record<string, string> = {}) => {
      const all = new URLSearchParams({ ...Object.fromEntries(search), ...more })
      return `${context.url}/p/${project.id}${page}?${all.toString()}`
    },
    about: { from, to, timeZone },
  }
}
