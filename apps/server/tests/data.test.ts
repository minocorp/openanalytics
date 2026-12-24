import { afterAll, expect, spyOn, test } from "bun:test"
import { eq } from "drizzle-orm"

import type { Context } from "../src/context.ts"
import { DAY } from "../src/dates.ts"
import { events, issues, people, projects, sessions, sourceMaps } from "../src/db/schema.ts"
import { send } from "../src/errors/alerts.ts"
import { exportEvents } from "../src/events/export.ts"
import { forget } from "../src/jobs.ts"
import { testClient, testIngest } from "./setup.ts"

const { db, clock, post, batch } = await testIngest()
const client = testClient(db, () => clock.now)
const failure = {
  name: "error",
  properties: { type: "Error", message: 'a "quoted", text\nin two lines' },
}

test("the export is every event, as CSV", async () => {
  await post(batch([{ path: "/가게" }, failure]))
  await post(batch([{}], { key: "other" }))
  const access = { userId: "me", projectId: null, canWrite: false, isAdmin: false }
  const answer = await exportEvents({ db, access } as unknown as Context, "app")
  const text = await answer.text()
  expect(answer.headers.get("content-disposition")).toContain("app-events.csv")
  expect(text.split("\n")[0]).toStartWith("at,name,person_id")
  expect(text).toContain("/가게")
  expect(text).toContain('""a \\""quoted\\"", text\\nin two lines""')
  expect(text.trim().split("\n")).toHaveLength(3)
})

test("deleting a person leaves nothing of them", async () => {
  const visit = crypto.randomUUID()
  await post(batch([{}, failure], { visit, user: { id: "kim", properties: { plan: "pro" } } }))
  await post(batch([{}], { user: { id: "lee" } }))
  await client.deletePerson({ project: "app", person: "kim" })
  for (const table of [events, sessions])
    expect(await db.$count(table, eq(table.personId, "kim"))).toBe(0)
  expect(await db.$count(people, eq(people.id, "kim"))).toBe(0)
  expect(await db.$count(events, eq(events.personId, "lee"))).toBe(1)
  await expect(client.deletePerson({ project: "app", person: "kim" })).rejects.toThrow("no person")
})

test("a project keeps its data as long as it says", async () => {
  await db.delete(events)
  await post(batch([{}, failure], { user: { id: "old", properties: { a: 1 } } }))
  clock.now = new Date(clock.now.getTime() + 100 * DAY)
  await post(batch([{}], { user: { id: "new", properties: { a: 1 } } }))
  await forget(db, clock.now)
  expect(await db.$count(events)).toBe(3)
  await client.updateProject({ project: "app", keepDays: 90 })
  await forget(db, clock.now)
  expect((await db.select().from(events)).map(({ personId }) => personId)).toEqual(["new"])
  expect((await db.select().from(people)).map(({ id }) => id)).toEqual(["new"])
  expect(await db.$count(issues, eq(issues.projectId, "app"))).toBe(0)
})

test("source maps stay until much newer ones come", async () => {
  const upload = (file: string) => client.uploadSourceMap({ project: "app", file, map: "{}" })
  const files = async () => (await db.select().from(sourceMaps)).map(({ file }) => file)
  await upload("one.js")
  clock.now = new Date(clock.now.getTime() + 200 * DAY)
  await forget(db, clock.now)
  expect(await files()).toEqual(["one.js"])
  await upload("two.js")
  await forget(db, clock.now)
  expect(await files()).toEqual(["two.js"])
})

test("settings are changed one by one, and checked", async () => {
  const changed = await client.updateProject({
    project: "app",
    ignored: ["10.0.0.0/8", "/admin"],
    webhook: "https://hook.test/x",
  })
  expect(changed).toMatchObject({ name: "App", keepDays: 90, ignored: ["10.0.0.0/8", "/admin"] })
  for (const wrong of [
    { ignored: ["admin"] },
    { webhook: "ftp://x" },
    { timeZone: "Mars" },
    { name: "" },
  ])
    await expect(client.updateProject({ project: "app", ...wrong })).rejects.toThrow()
})

test("deleting a project takes everything with it", async () => {
  await post(batch([failure]))
  await client.saveGroup({ project: "app", name: "All", selection: {} })
  await client.deleteProject({ project: "app" })
  expect(await db.$count(events, eq(events.projectId, "app"))).toBe(0)
  expect((await db.select().from(projects)).map(({ id }) => id)).toEqual(["other"])
})

test("chat services get what they understand, and nobody is called", async () => {
  const sent: unknown[] = []
  const fetching = spyOn(globalThis, "fetch").mockImplementation((async (
    _: string,
    { body }: { body: string },
  ) => {
    sent.push(JSON.parse(body))
    return new Response(null, { status: 204 })
  }) as unknown as typeof fetch)
  afterAll(() => fetching.mockRestore())
  const text = "New: <!channel> @everyone"
  for (const address of [
    "https://discord.com/api/webhooks/1/x",
    "https://hooks.slack.com/services/x",
    "https://mine.test/",
  ])
    expect(await send(address, { text, total: 1 })).toEqual({ ok: true, answer: "It answered 204" })
  expect(sent).toEqual([
    { content: text, allowed_mentions: { parse: [] } },
    { text: "New: &lt;!channel&gt; @everyone" },
    { text, total: 1 },
  ])
  fetching.mockRestore()
})
