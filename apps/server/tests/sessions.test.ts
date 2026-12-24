import { beforeEach, expect, test } from "bun:test"
import { asc } from "drizzle-orm"

import { events, people, sessions } from "../src/db/schema.ts"
import { CHROME, SAFARI, testIngest } from "./setup.ts"

const { db, clock, post, batch } = await testIngest()
const MINUTE = 60_000
const start = Date.parse("2026-12-23T03:00:00Z")

beforeEach(async () => {
  clock.now = new Date(start)
  await Promise.all([db.delete(events), db.delete(sessions), db.delete(people)])
})

const at = (minute: number) => {
  clock.now = new Date(start + minute * MINUTE)
}
const all = () =>
  db.select().from(sessions).orderBy(asc(sessions.startedAt), asc(sessions.personId))

test("pages opened one after another are one session, although each page load is new", async () => {
  await post(batch([{ path: "/" }], { source: "google.com" }))
  at(10)
  await post(batch([{ path: "/pricing" }]))
  at(35)
  await post(batch([{ path: "/docs" }]))
  const [session, ...rest] = await all()
  expect(rest).toEqual([])
  expect(session).toMatchObject({
    views: 3,
    entryPage: "/",
    exitPage: "/docs",
    source: "google.com",
    startedAt: new Date(start),
    endedAt: new Date(start + 35 * MINUTE),
  })
  expect(session.pages.toSorted()).toEqual(["/", "/docs", "/pricing"])
})

test("half an hour without activity ends a session", async () => {
  await post(batch([{}]))
  at(30)
  await post(batch([{}]))
  at(61)
  await post(batch([{}]))
  expect((await all()).map((session) => session.views)).toEqual([2, 1])
})

test("reading one page for an hour is one session", async () => {
  const visit = crypto.randomUUID()
  await post(batch([{}], { visit }))
  at(60)
  await post(batch([{ name: "page_leave", seconds: 3590 }], { visit }))
  const found = await all()
  expect(found).toHaveLength(1)
  expect(found[0]).toMatchObject({ views: 1, seconds: 3590 })
})

test("events that arrive late join two sessions into one", async () => {
  await post(batch([{ path: "/a" }]))
  at(50)
  await post(batch([{ path: "/c" }]))
  expect(await all()).toHaveLength(2)
  await post(batch([{ path: "/b", ago: 25 * MINUTE }]))
  const found = await all()
  expect(found).toHaveLength(1)
  expect(found[0]).toMatchObject({ views: 3, entryPage: "/a", exitPage: "/c" })
})

test("a batch that is sent again is stored once", async () => {
  const once = batch([{}, { name: "click", path: "/" }])
  expect((await post(once)).status).toBe(200)
  expect((await post(once)).status).toBe(200)
  expect(await db.$count(events)).toBe(2)
  expect(await all()).toMatchObject([{ views: 1, actions: 1 }])
})

test("someone who signs in on a page was that person since the page opened", async () => {
  const visit = crypto.randomUUID()
  await post(batch([{ path: "/login" }], { visit }))
  at(1)
  await post(
    batch([{ path: "/today" }], { visit, user: { id: "u1", properties: { plan: "pro" } } }),
  )
  expect(await all()).toMatchObject([
    { personId: "u1", identity: "user", views: 2, entryPage: "/login" },
  ])
  expect(await db.select().from(people)).toMatchObject([{ id: "u1", properties: { plan: "pro" } }])
})

test("an app that says who it is on every page load has no visitors on top", async () => {
  for (const minute of [0, 5, 10]) {
    at(minute)
    const visit = crypto.randomUUID()
    await post(batch([{}], { visit }))
    await post(batch([{ name: "click" }], { visit, user: { id: "u1" } }))
  }
  expect(await all()).toMatchObject([{ personId: "u1", views: 3, actions: 3 }])
})

test("what was sent before signing in still belongs to them when it arrives after", async () => {
  const visit = crypto.randomUUID()
  await post(batch([{ path: "/today" }], { visit, user: { id: "u1" } }))
  await post(batch([{ path: "/login", ago: MINUTE }], { visit }))
  expect(await all()).toMatchObject([{ personId: "u1", views: 2, entryPage: "/login" }])
})

test("without anything stored, an earlier page load stays someone else's", async () => {
  await post(batch([{ path: "/" }]))
  at(5)
  await post(batch([{ path: "/today" }], { user: { id: "u1" } }))
  expect((await all()).map((session) => session.identity)).toEqual(["day", "user"])
})

test("a remembered device becomes the person who signs in, but never a second person", async () => {
  const device = crypto.randomUUID()
  await post(batch([{ path: "/" }], { device }))
  at(24 * 60)
  await post(batch([{ path: "/today" }], { device, user: { id: "u1" } }))
  expect((await all()).map((session) => session.personId)).toEqual(["u1", "u1"])
  at(48 * 60)
  await post(batch([{ path: "/today" }], { device, user: { id: "u2" } }))
  expect((await all()).map((session) => session.personId)).toEqual(["u1", "u1", "u2"])
})

test("visitors are apart by network, browser, project and day", async () => {
  await post(batch([{}]))
  await post(batch([{}]), { ip: "1.1.1.1" })
  await post(batch([{}]), { agent: SAFARI })
  await post(batch([{}], { key: "other" }))
  expect(new Set((await all()).map((session) => session.personId)).size).toBe(4)
  at(13 * 60)
  await post(batch([{}]))
  expect(new Set((await all()).map((session) => session.personId)).size).toBe(5)
})

test("a visitor's day is the project's day, not that of the server", async () => {
  clock.now = new Date("2026-12-22T23:55:00Z")
  await post(batch([{}]))
  clock.now = new Date("2026-12-23T00:05:00Z")
  await post(batch([{}]))
  expect(await all()).toHaveLength(1)
})

test("an error counts against its session, and is no activity of the person", async () => {
  await post(batch([{}, { name: "error" }, { name: "web_speed" }]))
  await post(batch([{}, { name: "order_placed" }]), { ip: "1.1.1.1" })
  const found = (await all()).toSorted((a, b) => a.errors - b.errors)
  expect(found).toMatchObject([
    { errors: 0, actions: 1 },
    { errors: 1, actions: 0 },
  ])
})

test("batches that arrive together count once each", async () => {
  await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      post(
        batch([{ ago: i * MINUTE }], {
          visit: "11111111-1111-4111-8111-111111111111",
          ...(i % 2 && { user: { id: "u1" } }),
        }),
      ),
    ),
  )
  expect(await all()).toMatchObject([{ personId: "u1", views: 40 }])
})

test("sessions rebuilt from any order of arrival are the same", async () => {
  const minutes = [0, 3, 29, 60, 89, 120, 121, 200, 229, 259]
  const views = async (order: number[]) => {
    await Promise.all([db.delete(events), db.delete(sessions)])
    at(300)
    for (const minute of order)
      await post(batch([{ path: `/${minute}`, ago: (300 - minute) * MINUTE }]), { agent: CHROME })
    return (await all()).map(({ startedAt, endedAt, views, entryPage, exitPage }) => ({
      startedAt,
      endedAt,
      views,
      entryPage,
      exitPage,
    }))
  }
  const inOrder = await views(minutes)
  expect(inOrder.map((session) => session.views)).toEqual([3, 2, 2, 3])
  expect(await views(minutes.toReversed())).toEqual(inOrder)
  expect(await views([60, 0, 259, 121, 29, 200, 89, 3, 229, 120])).toEqual(inOrder)
})
