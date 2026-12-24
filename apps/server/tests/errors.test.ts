import { afterAll, beforeEach, expect, test } from "bun:test"
import { eq } from "drizzle-orm"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { runInNewContext } from "node:vm"

import type { Event } from "@openanalytics/contract/ingest"

import { events, issues, projects, releases, sessions, sourceMaps } from "../src/db/schema.ts"
import { sendAlerts } from "../src/errors/alerts.ts"
import { parseStack } from "../src/errors/stack.ts"
import { testClient, testIngest } from "./setup.ts"

const { db, clock, post, batch } = await testIngest()
const client = testClient(db, () => clock.now)
const start = clock.now

const dir = await mkdtemp(join(tmpdir(), "openanalytics-"))
afterAll(() => rm(dir, { recursive: true }))

const received: Record<string, any>[] = []
let answer = 200
const hook = Bun.serve({
  port: 0,
  async fetch(request) {
    received.push((await request.json()) as Record<string, any>)
    return new Response(null, { status: answer })
  },
})
afterAll(() => hook.stop(true))

beforeEach(async () => {
  clock.now = start
  received.length = 0
  answer = 200
  await db.delete(events)
  await Promise.all([
    db.delete(issues),
    db.delete(sessions),
    db.delete(releases),
    db.delete(sourceMaps),
  ])
  await db.update(projects).set({ webhook: hook.url.href })
})

const wait = (minutes: number) => {
  clock.now = new Date(clock.now.getTime() + minutes * 60_000)
}

const failure = (more: Record<string, string> = {}): Partial<Event> => ({
  name: "error",
  path: "/inbox",
  properties: {
    type: "TypeError",
    message: "x is undefined",
    stack: "TypeError: x is undefined\n    at a (https://example.com/assets/app.js:1:10)",
    handled: false,
    ...more,
  },
})

async function build(source: string) {
  await Bun.write(`${dir}/sync-engine.ts`, source)
  const { outputs } = await Bun.build({
    entrypoints: [`${dir}/sync-engine.ts`],
    target: "browser",
    minify: true,
    sourcemap: "external",
  })
  const [code, map] = await Promise.all(outputs.map((output) => output.text()))
  return { code, map }
}

function stackOf(code: string, file: string) {
  let stack = ""
  const report = (error: Error) => (stack = error.stack!)
  runInNewContext(code, { report }, { filename: `https://example.com/assets/${file}` })
  return stack
}

const engine = (extra = "") => `${extra}
class SyncEngine {
  flushOutbox(item: string) {
    if (item.length > 2) throw new TypeError("Server version is newer than " + item)
  }
}
const save = (engine: SyncEngine) => engine.flushOutbox("note")
try {
  save(new SyncEngine())
} catch (error) {
  report(error)
}
`

test("stacks of every browser are read", () => {
  const place = { function: "f", file: "/a.js", line: 1, column: 2 }
  const places = parseStack(`TypeError: no
    at f (https://example.com/a.js?v=1:1:2)
    at async f (https://example.com/a.js:1:2)
f@https://example.com/a.js:1:2
https://example.com/a.js:1:2
    at new Promise (<anonymous>)
    at https://example.com/a.js:1:2`)
  expect(places).toEqual([
    place,
    place,
    place,
    { ...place, function: "" },
    { ...place, function: "" },
  ])
})

test("an error leads to the original line, and a new build is still the same error", async () => {
  const [one, two] = await Promise.all([build(engine()), build(engine("const moved = 1\n\n"))])
  for (const [file, { map }] of [
    ["app-1.js", one],
    ["app-2.js", two],
  ] as const)
    await client.uploadSourceMap({ project: "app", file: `assets/${file}`, version: "", map })

  for (const [file, { code }, version] of [
    ["app-1.js", one, "1.0"],
    ["app-2.js", two, "1.1"],
  ] as const) {
    const stack = stackOf(code, file)
    await post(
      batch(
        [
          { path: "/inbox", ago: 2000 },
          { name: "click", ago: 1000, properties: { text: "Save" } },
          failure({ stack }),
        ],
        { version },
      ),
    )
    wait(1)
  }

  const { errors, total } = await client.errors({ project: "app" })
  expect(total).toBe(1)
  expect(errors[0]).toMatchObject({
    times: 2,
    people: 1,
    firstVersion: "1.0",
    lastVersion: "1.1",
    location: { function: "SyncEngine.flushOutbox", line: 6 },
    status: "open",
    returned: false,
  })
  expect(errors[0].daily.at(-1)).toBe(2)

  const { latest, lastThings, sessions, versions } = await client.error({
    project: "app",
    error: errors[0].id,
  })
  expect(latest).toMatchObject({ mapped: true, handled: false, version: "1.1", context: {} })
  const [frame, caller] = latest!.frames
  expect(frame.file).toEndWith("sync-engine.ts")
  expect(frame.code!.lines[frame.line - frame.code!.from]).toContain("Server version is newer")
  expect(caller).toMatchObject({ function: "save", library: false })
  expect(latest!.before.map(({ name }) => name)).toEqual([
    "page_view",
    "click",
    "error",
    "page_view",
    "click",
  ])
  expect([lastThings, sessions]).toEqual([1, 1])
  expect(versions).toEqual([
    { value: "1.0", people: 1 },
    { value: "1.1", people: 1 },
  ])
})

test("without a source map, errors are told apart by what they say", async () => {
  await post(
    batch([failure({ message: "Order 123 failed" }), failure({ message: "Order 456 failed" })]),
  )
  await post(batch([failure({ message: "No network" }), failure({ stack: "" })]))
  const { errors } = await client.errors({ project: "app" })
  expect(errors.map(({ times }) => times)).toEqual([2, 1, 1])
})

test("a resolved error opens again only in the version with the fix or later", async () => {
  const send = async (version: string) => {
    wait(1)
    await post(batch([failure()], { version }))
    const { id, status, returned } = (await db.select().from(issues)).map((issue) => ({
      ...issue,
      returned: issue.returnedAt !== null,
    }))[0]
    return { id, status, returned }
  }
  const { id } = await send("1.0")
  await client.updateError({ project: "app", error: id, status: "resolved", version: "1.1" })
  expect(await send("1.0")).toMatchObject({ status: "resolved" })
  await post(batch([{}], { version: "1.1" }))
  expect(await send("1.0")).toMatchObject({ status: "resolved" })
  expect(await send("1.1")).toMatchObject({ status: "open", returned: true })

  await client.updateError({ project: "app", error: id, status: "resolved" })
  expect(await send("1.1")).toMatchObject({ status: "resolved" })
  expect(await send("1.2")).toMatchObject({ status: "open", returned: true })

  await client.updateError({ project: "app", error: id, status: "ignored" })
  expect(await send("1.3")).toMatchObject({ status: "ignored", returned: false })
  expect((await client.errors({ project: "app" })).total).toBe(0)
  expect((await client.errors({ project: "app", status: "ignored" })).total).toBe(1)
})

test("a site without versions hears about every return", async () => {
  await post(batch([failure()]))
  const [{ id }] = await db.select().from(issues)
  await client.updateError({ project: "app", error: id, status: "resolved" })
  wait(1)
  await post(batch([failure()]))
  expect((await db.select().from(issues))[0].status).toBe("open")
})

test("the webhook hears once about new errors and once about returned ones", async () => {
  await post(
    batch([failure(), failure(), failure({ message: "@everyone run rm -rf" })], { version: "1.0" }),
  )
  answer = 500
  await sendAlerts(db, "https://oa.test", clock.now)
  answer = 200
  await sendAlerts(db, "https://oa.test", clock.now)
  await sendAlerts(db, "https://oa.test", clock.now)
  expect(received).toHaveLength(2)
  expect(received[1]).toEqual(received[0])
  expect(received[1]).toMatchObject({ project: "app", total: 2 })
  expect(received[1].text).toContain(
    "New in 1.0: TypeError: x is undefined\nhttps://oa.test/p/app/errors/",
  )

  const [{ id }] = received[1].errors as { id: number }[]
  await client.updateError({ project: "app", error: id, status: "resolved" })
  wait(1)
  await post(batch([failure()], { version: "1.1" }))
  await post(batch([failure()], { version: "1.1" }))
  await sendAlerts(db, "https://oa.test", clock.now)
  await sendAlerts(db, "https://oa.test", clock.now)
  expect(received).toHaveLength(3)
  expect(received[2].errors).toMatchObject([{ id, reason: "returned", version: "1.1" }])
})

test("a webhook that is gone does not pile up", async () => {
  await post(batch([failure()]))
  answer = 500
  wait(25 * 60)
  await sendAlerts(db, "https://oa.test", clock.now)
  expect(received).toHaveLength(0)
  expect((await db.select().from(issues))[0].alert).toBeNull()
})

test("bots and developers have errors, but no issues", async () => {
  await post(batch([failure()], { development: true }))
  await post(batch([failure()], { automated: true }))
  expect(await db.$count(issues)).toBe(0)
  expect(await db.$count(events)).toBe(2)
})

test("many at once are still one error", async () => {
  await Promise.all(
    Array.from({ length: 12 }, (_, i) => post(batch([failure()]), { ip: `168.126.63.${i}` })),
  )
  const { errors } = await client.errors({ project: "app" })
  expect(errors).toMatchObject([{ times: 12, people: 12 }])
})

test("an error of another project is not found", async () => {
  await post(batch([failure()]))
  const [{ id }] = await db.select().from(issues).where(eq(issues.projectId, "app"))
  await expect(client.error({ project: "other", error: id })).rejects.toThrow("There is no error")
  await expect(
    client.updateError({ project: "other", error: id, status: "ignored" }),
  ).rejects.toThrow()
})
