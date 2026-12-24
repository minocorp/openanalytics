import { createRouterClient } from "@orpc/server"
import { afterAll } from "bun:test"
import { Client } from "pg"

import type { Batch, Event } from "@openanalytics/contract/ingest"

import type { Access } from "../src/access/access.ts"
import type { Context } from "../src/context.ts"
import { connect, type Db } from "../src/db/connect.ts"
import { projects } from "../src/db/schema.ts"
import { createIngest } from "../src/ingest/receive.ts"
import { router } from "../src/router.ts"

const server =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5433/postgres"

async function admin(statement: string) {
  const client = new Client(server)
  await client.connect()
  await client.query(statement)
  await client.end()
}

export async function temporaryDatabase() {
  const name = `test_${crypto.randomUUID().replaceAll("-", "")}`
  await admin(`create database ${name}`)
  const url = new URL(server)
  url.pathname = name
  const { db, close } = await connect(url.href)
  return {
    db,
    close: async () => {
      await close()
      await admin(`drop database ${name} with (force)`)
      await admin(`drop role if exists ${name}_reader`)
    },
  }
}

export async function testDatabase() {
  const { db, close } = await temporaryDatabase()
  afterAll(close)
  return db
}

export const testClient = (db: Db, now: () => Date, access: Partial<Access> = {}) =>
  createRouterClient(router, {
    context: {
      db,
      auth: undefined as unknown as Context["auth"],
      url: "https://numbers.test",
      now,
      access: { userId: "me", projectId: null, canWrite: true, isAdmin: true, ...access },
    },
  })

export const SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"
export const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"

const request = (url: string, body: string, headers: Record<string, string>) =>
  new Request(url, {
    method: "POST",
    body,
    headers: { ...headers, "content-length": String(new Blob([body]).size) },
  })

export async function testIngest() {
  const db = await testDatabase()
  await db.insert(projects).values([
    { id: "app", name: "App", key: "app", domains: ["example.com"], timeZone: "Asia/Seoul" },
    { id: "other", name: "Other", key: "other", domains: [], timeZone: "UTC" },
  ])
  const clock = { now: new Date("2026-12-23T03:00:00Z") }
  const receive = await createIngest({ db, now: () => clock.now, proxies: { count: 0 } })

  const post = (
    body: unknown,
    { ip = "168.126.63.1", agent = CHROME, origin = "https://example.com" } = {},
  ) =>
    receive(
      request("http://server/e", typeof body === "string" ? body : JSON.stringify(body), {
        "user-agent": agent,
        origin,
      }),
      ip,
    )

  const batch = (events: Partial<Event>[], rest: Partial<Batch> = {}): Batch => ({
    key: "app",
    id: crypto.randomUUID(),
    visit: crypto.randomUUID(),
    events: events.map((event) => ({ name: "page_view", ago: 0, path: "/", ...event })),
    ...rest,
  })

  return { db, clock, post, batch }
}
