import { beforeEach, expect, test } from "bun:test"

import { events, projects, releases, sessions } from "../src/db/schema.ts"
import { clientAddress } from "../src/ingest/visitor.ts"
import { CHROME, SAFARI, testIngest } from "./setup.ts"

const { db, post, batch } = await testIngest()
const stored = () => db.select().from(events)

beforeEach(async () => {
  await Promise.all([db.delete(events), db.delete(sessions), db.delete(releases)])
})

test("knows the country and the browser, and keeps no address", async () => {
  await post(batch([{}], { version: "2.4.0" }), { agent: SAFARI })
  const [event] = await stored()
  expect(event).toMatchObject({
    country: "KR",
    browser: "Safari",
    os: "iOS",
    device: "Mobile",
    version: "2.4.0",
    traffic: "real",
  })
  expect(JSON.stringify(event)).not.toContain("168.126")
  expect(await db.select().from(releases)).toMatchObject([{ version: "2.4.0" }])
})

test("sets bots and developers apart", async () => {
  await post(batch([{}]), {
    agent: "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
  })
  await post(batch([{}], { automated: true }))
  await post(batch([{}], { version: "dev" }), { origin: "http://localhost:3000" })
  await post(batch([{}], { development: true }))
  expect((await stored()).map((event) => event.traffic).toSorted()).toEqual([
    "bot",
    "bot",
    "development",
    "development",
  ])
  expect(await db.$count(releases)).toBe(0)
})

test("takes events only from the project's domains", async () => {
  const from = async (origin: string) => (await post(batch([{}]), { origin })).status
  expect(await from("https://www.example.com")).toBe(200)
  expect(await from("https://example.com.evil.test")).toBe(403)
  expect(await from("https://notexample.com")).toBe(403)
  expect(await from("null")).toBe(403)
  expect((await post(batch([{}], { key: "nope" }))).status).toBe(401)
  expect(await db.$count(events)).toBe(1)
})

test("answers nonsense without failing", async () => {
  expect((await post("{")).status).toBe(400)
  expect((await post([])).status).toBe(400)
  expect((await post({ key: "app" })).status).toBe(400)
  expect((await post(batch([{ ago: -1 }]))).status).toBe(400)
  expect((await post(batch([]))).status).toBe(200)
  expect((await post(batch([{}]), { agent: "" })).status).toBe(200)
  expect((await post(batch([{}]), { ip: "not an address" })).status).toBe(200)
})

test("stores any text there is", async () => {
  const strange = "null \u0000, half \ud83d, quote ' \" \\u0000 ; drop table events"
  await post(batch([{ path: `/${strange}`, name: strange, properties: { [strange]: [strange] } }]))
  const [event] = await stored()
  expect(event.path).toStartWith("/null , half \ufffd, quote ' \" \\u0000")
  expect(Object.keys(event.properties)).toHaveLength(1)
})

test("cuts what is too long and says so", async () => {
  const many = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`p${i}`, i]))
  await post(
    batch([
      { name: "n".repeat(100), path: "/many", properties: many },
      { path: "/long", properties: { text: "x".repeat(100_000), last: 1 } },
      { path: "/fine", properties: { a: 1 } },
    ]),
  )
  const by = Object.fromEntries((await stored()).map((event) => [event.path, event]))
  expect(by["/many"].name).toHaveLength(64)
  expect(Object.keys(by["/many"].properties)).toHaveLength(51)
  expect(by["/many"].properties.truncated).toBe(true)
  expect(JSON.stringify(by["/long"].properties).length).toBeLessThan(33_000)
  expect(by["/long"].properties).toMatchObject({ last: 1, truncated: true })
  expect(by["/fine"].properties).toEqual({ a: 1 })
})

test("one address cannot flood a project", async () => {
  const flood = Array.from({ length: 200 }, () => ({}))
  const statuses = await Promise.all(
    Array.from({ length: 12 }, async () => (await post(batch(flood), { ip: "9.9.9.9" })).status),
  )
  expect(statuses).toContain(200)
  expect(statuses).toContain(429)
  expect((await post(batch([{}]), { agent: CHROME })).status).toBe(200)
})

test("does not count the addresses and pages the project ignores", async () => {
  const ignored = ["203.0.113.0/24", "2001:db8::1", "/admin"]
  await db.update(projects).set({ ignored })
  const paths = [{ path: "/admin" }, { path: "/admin/users" }, { path: "/administer" }]
  await post(batch(paths))
  await post(batch([{}]), { ip: "203.0.113.9" })
  await post(batch([{}]), { ip: "2001:db8:0::1" })
  await post(batch([{ path: "/kept" }]), { ip: "203.0.114.9" })
  await db.update(projects).set({ ignored: [] })
  expect((await stored()).map(({ path }) => path).toSorted()).toEqual(["/administer", "/kept"])
})

test("pages that differ only by an id are one page", async () => {
  const paths = [
    "/orders/550e8400-e29b-41d4-a716-446655440000/edit",
    "/orders/123456",
    "/u/cm5x8k2v90000abcd1234efgh",
    "/blog/2026/what-we-learned",
    "/%EA%B0%80%EA%B2%8C?tab=1",
    "/100%",
  ]
  await post(batch(paths.map((path) => ({ path }))))
  expect((await stored()).map(({ path }) => path)).toEqual([
    "/orders/:id/edit",
    "/orders/:id",
    "/u/:id",
    "/blog/2026/what-we-learned",
    "/가게?tab=1",
    "/100%",
  ])
})

test("a request that is too large is turned away unread", async () => {
  const { status } = await post(batch([{ properties: { text: "x".repeat(1_100_000) } }]))
  expect(status).toBe(413)
})

test("the address is the one the nearest trusted proxy saw", () => {
  const seen = (count: number, header?: string) =>
    clientAddress(
      new Request("http://server/e", {
        headers: {
          "x-forwarded-for": "6.6.6.6, 1.1.1.1, 2.2.2.2",
          "cf-connecting-ip": "4.4.4.4",
        },
      }),
      "::ffff:3.3.3.3",
      { count, header },
    )
  expect([seen(0), seen(1), seen(2), seen(9)]).toEqual(["3.3.3.3", "2.2.2.2", "1.1.1.1", "3.3.3.3"])
  expect([seen(1, "cf-connecting-ip"), seen(1, "x-real-ip")]).toEqual(["4.4.4.4", "3.3.3.3"])
})
