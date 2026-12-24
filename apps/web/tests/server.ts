import { Client } from "pg"

import { createApp } from "../../server/src/app.ts"
import { connect } from "../../server/src/db/connect.ts"
import {
  events,
  issues as issuesTable,
  people,
  projects,
  releases,
  sessions,
} from "../../server/src/db/schema.ts"
import {
  historyOf,
  issues,
  NOW,
  projects as names,
  releases as versions,
  sessionsOf,
  TIME_ZONE,
  TODAY,
} from "./data.ts"

const PORT = 5180
const SITE_PORT = 5181
const database = new URL(
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5433/postgres",
)

const admin = new Client(database.href)
await admin.connect()
await admin.query("drop database if exists web_test with (force)")
await admin.query("create database web_test")
await admin.end()
database.pathname = "web_test"
const { db } = await connect(database.href)

await db.insert(projects).values(
  names.map((project, i) => ({
    ...project,
    key: `key-${project.id}`,
    domains: [],
    timeZone: TIME_ZONE,
    createdAt: new Date(NOW + i),
  })),
)
type AnyTable = Parameters<typeof db.insert>[0]
async function insertAll<Table extends AnyTable>(table: Table, rows: Table["$inferInsert"][]) {
  for (let i = 0; i < rows.length; i += 2000)
    await db
      .insert(table)
      .values(rows.slice(i, i + 2000))
      .onConflictDoNothing()
}

const issueIds = new Map<string, number>()
for (const [name, { status, returned, type, message, mapped, frames }] of Object.entries(issues)) {
  const own = frames.find(({ library }) => !library)
  const hits = sessionsOf["my-app"].filter(({ failed }) => failed)
  const [{ id }] = await db
    .insert(issuesTable)
    .values({
      projectId: "my-app",
      fingerprint: name,
      type,
      message,
      location: mapped && own ? { function: own.function, file: own.file, line: own.line } : null,
      status,
      resolvedAt: status === "resolved" || returned ? new Date(NOW) : null,
      returnedAt: returned ? new Date(NOW) : null,
      firstSeenAt: new Date(hits[0].start),
      lastSeenAt: new Date(hits.at(-1)!.start),
      firstVersion: hits[0].version,
      lastVersion: hits.at(-1)!.version,
    })
    .returning({ id: issuesTable.id })
  issueIds.set(name, id)
}

for (const [projectId, visits] of Object.entries(sessionsOf)) {
  const rows = historyOf(projectId).map(({ visit, happened }) => {
    const { person, signedIn, start, failed, pages, ...rest } = visit
    const row = {
      ...rest,
      projectId,
      personId: person,
      identity: signedIn ? ("user" as const) : ("day" as const),
      traffic: "real" as const,
      startedAt: new Date(start),
      endedAt: new Date(Math.min(start + visit.seconds * 1000, NOW)),
      views: pages.length,
      errors: failed ? 1 : 0,
      pages: [...new Set(pages)],
      entryPage: pages[0],
      exitPage: pages.at(-1)!,
    }
    const visitId = crypto.randomUUID()
    const occurrences = happened.map(({ issue, at, ...event }) => ({
      ...row,
      ...event,
      at: new Date(at),
      visitId,
      issueId: issue && projectId === "my-app" ? issueIds.get(issue) : null,
    }))
    return { row, occurrences }
  })
  await insertAll(
    sessions,
    rows.map(({ row }) => row),
  )
  await insertAll(
    events,
    rows.flatMap(({ occurrences }) => occurrences),
  )
  await insertAll(
    people,
    visits
      .filter(({ signedIn }) => signedIn)
      .map(({ person, start }) => ({
        projectId,
        id: person,
        properties: { plan: person.charCodeAt(2) % 3 ? "free" : "pro" },
        updatedAt: new Date(start),
      })),
  )
}
await db.insert(releases).values(
  versions.map(({ version, day }) => ({
    projectId: "my-app",
    version,
    firstSeenAt: new Date(NOW + (day - TODAY) * 86_400_000),
  })),
)

const { setupLink } = await createApp({
  db,
  url: `http://localhost:${PORT}`,
  port: PORT,
  now: () => new Date(NOW),
})

Bun.serve({
  port: SITE_PORT,
  fetch(request) {
    const snippet = new URL(request.url).searchParams.get("snippet") ?? ""
    return new Response(
      `<!doctype html><title>Shop</title><head>${snippet}</head>
      <h1>Shop</h1><button>Buy</button><a href="#more">More</a>
      <button onclick="history.pushState({}, '', '/cart')">Cart</button>
      <button onclick="undefinedFunction()">Break</button>`,
      { headers: { "content-type": "text/html" } },
    )
  },
})

console.log(`Ready ${setupLink}`)
