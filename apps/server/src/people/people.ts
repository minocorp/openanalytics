import { ORPCError } from "@orpc/server"
import { and, eq, type SQL, sql } from "drizzle-orm"

import { allowedToWrite, projectOf } from "../access/access.ts"
import { groupFilter, peopleOf, resolve } from "../analytics/scope.ts"
import { api, type Context } from "../context.ts"
import { events, people as table, sessions } from "../db/schema.ts"
import { occurrences } from "../events/occurrence.ts"
import { lockPerson } from "../ingest/sessions.ts"

const MOST_EVENTS = 300

type Facts = {
  id: string
  signed_in: boolean
  first_seen: string
  last_seen: string
  sessions: number
  errors: number
  source: string
  country: string
  browser: string
  os: string
  properties: Record<string, unknown> | null
}

const factsOf = (project: string, ids: SQL, traffic?: "real") => sql`
  select sessions.person_id as id,
    min(started_at) as first_seen, max(ended_at) as last_seen,
    count(*)::int as sessions, sum(errors)::int as errors,
    (array_agg(identity order by started_at desc))[1] = 'user' as signed_in,
    (array_agg(source order by started_at))[1] as source,
    (array_agg(country order by started_at desc))[1] as country,
    (array_agg(browser order by started_at desc))[1] as browser,
    (array_agg(os order by started_at desc))[1] as os,
    (select properties from people
      where people.project_id = ${project} and people.id = sessions.person_id) as properties
  from sessions
  where project_id = ${project} and person_id in (${ids})
    ${traffic ? sql`and traffic = ${traffic}` : sql``}
  group by sessions.person_id`

const toPerson = ({ signed_in, first_seen, last_seen, properties, ...person }: Facts) => ({
  ...person,
  signedIn: signed_in,
  firstSeen: new Date(first_seen).toISOString(),
  lastSeen: new Date(last_seen).toISOString(),
  properties: properties ?? {},
})

export const people = api.people.handler(async ({ context, input }) => {
  const { limit, project: id, ...selection } = input
  const { project, about, link, since } = await resolve(context, input)
  const chosen = peopleOf(context, project, {
    ...selection,
    filters: await groupFilter(context, project, input.filters),
  })
  const { rows } = await context.db.execute<Facts & { total: number }>(sql`
    with chosen as materialized (${chosen}),
    latest as (
      select person_id, max(ended_at) as last_seen
      from sessions
      where project_id = ${id} and traffic = 'real' and ended_at >= ${since}
        and started_at >= ${since} - interval '3 days'
        and person_id in (select person_id from chosen)
      group by person_id
      order by last_seen desc, person_id
      limit ${limit}
    )
    select facts.*, (select count(*) from chosen)::int as total
    from (${factsOf(id, sql`select person_id from latest`, "real")}) as facts
    order by last_seen desc, id
  `)
  const { did, stopped, within, away, properties } = selection
  return {
    ...about,
    link: link("/people", {
      ...(did.length && { did: JSON.stringify(did), within: String(within) }),
      ...(stopped && { stopped: "true" }),
      ...(away && { away: String(away) }),
      ...(Object.keys(properties).length && { properties: JSON.stringify(properties) }),
    }),
    total: rows[0]?.total ?? 0,
    people: rows.map((row) => {
      const { total: _, ...facts } = row
      return toPerson(facts)
    }),
  }
})

async function find({ db }: Context, project: string, person: string) {
  for (const traffic of ["real", undefined] as const) {
    const { rows } = await db.execute<Facts>(factsOf(project, sql`${person}`, traffic))
    if (rows[0]) return { person: toPerson(rows[0]), traffic }
  }
  throw new ORPCError("NOT_FOUND", { message: `There is no person "${person}"` })
}

export const person = api.person.handler(async ({ context, input }) => {
  const { db } = context
  const { limit, before } = input
  const project = await projectOf(context, input.project)
  const { person: found, traffic } = await find(context, project.id, input.person)
  const { rows: visits } = await db.execute<{
    started_at: string
    ended_at: string
    seconds: number
    source: string
    country: string
    browser: string
    os: string
    version: string
  }>(sql`
    select started_at, ended_at, seconds, source, country, browser, os, version from ${sessions}
    where ${and(
      eq(sessions.projectId, project.id),
      eq(sessions.personId, found.id),
      traffic && eq(sessions.traffic, traffic),
      before === undefined ? undefined : sql`${sessions.startedAt} < ${before}::timestamptz`,
    )}
    order by started_at desc limit ${limit + 1}
  `)
  return {
    ...found,
    timeZone: project.timeZone,
    link: `${context.url}/p/${project.id}/people/${encodeURIComponent(found.id)}`,
    visits: await Promise.all(
      visits.slice(0, limit).map(async ({ started_at, ended_at, ...visit }) => ({
        ...visit,
        startedAt: new Date(started_at).toISOString(),
        events: await occurrences(
          db,
          and(
            eq(events.projectId, project.id),
            eq(events.personId, found.id),
            sql`${events.at} between ${started_at}::timestamptz and ${ended_at}::timestamptz`,
          ),
          { limit: MOST_EVENTS, order: "oldest" },
        ),
      })),
    ),
    more: visits.length > limit,
  }
})

export const deletePerson = api.deletePerson.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  await context.db.transaction(async (tx) => {
    await lockPerson(tx, project.id, input.person)
    const [seen, , known] = [
      await tx
        .delete(sessions)
        .where(and(eq(sessions.projectId, project.id), eq(sessions.personId, input.person))),
      await tx
        .delete(events)
        .where(and(eq(events.projectId, project.id), eq(events.personId, input.person))),
      await tx
        .delete(table)
        .where(and(eq(table.projectId, project.id), eq(table.id, input.person))),
    ]
    if (!seen.rowCount && !known.rowCount)
      throw new ORPCError("NOT_FOUND", { message: `There is no person "${input.person}"` })
  })
  return { id: input.person }
})
