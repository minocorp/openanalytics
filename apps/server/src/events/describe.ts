import { and, eq, gte, sql } from "drizzle-orm"

import type { automatic } from "@openanalytics/contract/ingest"

import { allowedToWrite, projectOf } from "../access/access.ts"
import { api } from "../context.ts"
import { DAY } from "../dates.ts"
import { events, eventTypes } from "../db/schema.ts"
import { TABLES } from "./tables.ts"

const SAMPLE = 200
const MOST_TYPES = 200

const known: Record<(typeof automatic)[number], string> = {
  page_view: "A page was opened. Written as its path in actions, like /pricing",
  page_leave: "A page went out of sight. seconds is how long it was in sight",
  click: "A button or link was clicked. text is what it says",
  web_speed: "How fast a page was. Speed adds these up",
  request_failed: "The site asked a server for something and got an error, status 0 is no answer",
  error: "Something broke. Errors lists each kind once",
}

type Property = { name: string; type: string; example: string }

export const describe = api.describe.handler(async ({ context, input }) => {
  const { db } = context
  const project = await projectOf(context, input.project)
  const since = new Date(context.now().getTime() - 28 * DAY)
  const [{ rows }, written] = await Promise.all([
    db.execute<{ name: string; times: number; last_at: string; properties: Property[] | null }>(sql`
      with types as (
        select name, count(*) filter (where traffic = 'real')::int as times, max(at) as last_at
        from ${events}
        where ${and(eq(events.projectId, project.id), gte(events.at, since))} and traffic <> 'bot'
        group by name order by times desc, name limit ${MOST_TYPES}
      )
      select types.*, (
        select json_agg(json_build_object('name', key, 'type', type, 'example', example) order by key)
        from (
          select key, mode() within group (order by jsonb_typeof(value)) as type,
            left((array_agg(value #>> '{}'))[1], 100) as example
          from (
            select properties from ${events}
            where project_id = ${project.id} and name = types.name and at >= ${since}
              and traffic <> 'bot'
            order by at desc limit ${SAMPLE}
          ) as sample, jsonb_each(sample.properties)
          where jsonb_typeof(value) <> 'null'
          group by key
        ) as found
      ) as properties
      from types
    `),
    db.select().from(eventTypes).where(eq(eventTypes.projectId, project.id)),
  ])
  const meanings = new Map(written.map(({ name, description }) => [name, description]))
  const seen = new Set(rows.map(({ name }) => name))
  const isAutomatic = (name: string): name is keyof typeof known => name in known
  return {
    events: [
      ...rows,
      ...written
        .filter(({ name }) => !seen.has(name))
        .map(({ name }) => ({ name, times: 0, last_at: null, properties: null })),
    ].map(({ name, times, last_at, properties }) => ({
      name,
      description: meanings.get(name) ?? (isAutomatic(name) ? known[name] : ""),
      automatic: isAutomatic(name),
      times,
      lastAt: last_at && new Date(last_at).toISOString(),
      properties: properties ?? [],
    })),
    tables: TABLES,
  }
})

export const describeEvent = api.describeEvent.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  const { event: name, description } = input
  await context.db
    .insert(eventTypes)
    .values({ projectId: project.id, name, description })
    .onConflictDoUpdate({
      target: [eventTypes.projectId, eventTypes.name],
      set: { description },
    })
  return { event: name, description }
})
