import { expect, test } from "bun:test"

import type { Filters, Metrics, Property } from "@openanalytics/contract"
import { metrics, properties } from "@openanalytics/contract"

import { dateIn, DAY, plusDays } from "../src/dates.ts"
import { projects, releases, sessions } from "../src/db/schema.ts"
import { testClient, testDatabase } from "./setup.ts"

type Session = typeof sessions.$inferInsert
const now = new Date("2026-12-23T09:00:00Z")
const db = await testDatabase()

const client = testClient(db, () => now)

let seed = 7
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647
  return seed / 2_147_483_647
}
const pick = <T>(items: readonly T[]) => items[Math.floor(random() ** 1.7 * items.length)]

function session(projectId: string, more: Partial<Session> = {}): Session {
  const startedAt = new Date(now.getTime() - Math.floor(random() * 60 * DAY))
  const pages = [
    ...new Set(
      Array.from({ length: 1 + Math.floor(random() * 4) }, () =>
        pick(["/", "/pricing", "/docs", "/한글"]),
      ),
    ),
  ]
  const person = Math.floor(random() ** 2 * 400)
  const identity = person % 3 ? "device" : "user"
  return {
    projectId,
    personId: `p${person}`,
    startedAt,
    endedAt: new Date(startedAt.getTime() + 60_000),
    seconds: Math.floor(random() * 300),
    views: pages.length,
    actions: random() < 0.4 ? 1 : 0,
    errors: random() < 0.06 ? 1 : 0,
    pages,
    entryPage: pages[0],
    exitPage: pages.at(-1)!,
    identity,
    traffic: random() < 0.9 ? "real" : "bot",
    source: pick(["", "google.com", "news.test"]),
    campaign: pick(["", "launch"]),
    country: pick(["KR", "US", "JP", ""]),
    browser: pick(["Chrome", "Safari"]),
    os: pick(["macOS", "iOS"]),
    device: pick(["Desktop", "Mobile"]),
    version: pick(["", "1.0", "1.1"]),
    ...more,
  }
}

await db.insert(projects).values([
  { id: "busy", name: "Busy", key: "1", domains: [], timeZone: "America/New_York" },
  { id: "empty", name: "Empty", key: "2", domains: [], timeZone: "Asia/Seoul" },
  { id: "new", name: "New", key: "3", domains: [], timeZone: "Asia/Seoul" },
])
const busy = Array.from({ length: 4000 }, () => session("busy"))
for (let i = 0; i < busy.length; i += 1000)
  await db.insert(sessions).values(busy.slice(i, i + 1000))
await db.insert(sessions).values([
  session("new", {
    startedAt: new Date(now.getTime() - DAY),
    personId: "a",
    traffic: "real",
    identity: "day",
  }),
])
await db.insert(releases).values([
  { projectId: "busy", version: "1.0", firstSeenAt: new Date(now.getTime() - 20 * DAY) },
  { projectId: "busy", version: "0.9", firstSeenAt: new Date(now.getTime() - 200 * DAY) },
])

const valuesOf = (row: Session, property: Property) =>
  ({
    page: row.pages,
    entry_page: [row.entryPage],
    exit_page: [row.exitPage],
    source: [row.source],
    campaign: [row.campaign],
    country: [row.country],
    browser: [row.browser],
    os: [row.os],
    device: [row.device],
    version: [row.version],
  })[property]

const average = (numbers: number[]) =>
  numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : null

const byHand = (rows: Session[]): Metrics => ({
  visitors: new Set(rows.map((row) => row.personId)).size,
  active_users: new Set(
    rows.filter((row) => row.identity === "user" && row.actions > 0).map((row) => row.personId),
  ).size,
  sessions: rows.length,
  bounce_rate: average(rows.map((row) => Number(row.views <= 1 && row.actions === 0))),
  session_time: average(rows.map((row) => row.seconds)),
  error_free_sessions: average(rows.map((row) => Number(row.errors === 0))),
})

function expectSame(actual: Metrics, expected: Metrics) {
  for (const metric of metrics)
    if (expected[metric] === null) expect(actual[metric]).toBeNull()
    else expect(actual[metric]).toBeCloseTo(expected[metric], 8)
}

const dayOf = new Map(busy.map((row) => [row, dateIn("America/New_York", row.startedAt)]))

const chosen = (days: number, filters: Filters = {}, shift = 0) => {
  const first = plusDays(dateIn("America/New_York", now), 1 - days - shift)
  return busy.filter(
    (row) =>
      row.traffic === "real" &&
      dayOf.get(row)! >= first &&
      row.startedAt.getTime() <= now.getTime() - shift * DAY &&
      Object.entries(filters).every(([property, value]) =>
        valuesOf(row, property as Property).includes(value),
      ),
  )
}

const cases: Filters[] = [
  {},
  { page: "/pricing" },
  { country: "KR", browser: "Chrome" },
  { source: "", version: "1.1" },
  { country: "nowhere" },
]

test.each(cases)("the overview agrees with counting by hand: %j", async (filters) => {
  const result = await client.overview({ project: "busy", period: "28d", filters, daily: true })
  expectSame(result.metrics, byHand(chosen(28, filters)))
  expectSame(result.before!, byHand(chosen(28, filters, 28)))
  expect(result.daily).toHaveLength(28)
  const [rows, rowsBefore] = [chosen(28, filters), chosen(28, filters, 28)]
  for (const { day, metrics, before } of result.daily!) {
    const on = (date: string, rows: Session[]) =>
      byHand(rows.filter((row) => dayOf.get(row) === date))
    expectSame(metrics, on(day, rows))
    expectSame(before!, on(plusDays(day, -28), rowsBefore))
  }
})

test.each([...properties])("the breakdown by %s agrees with counting by hand", async (by) => {
  const filters = { country: "KR" }
  const result = await client.breakdown({ project: "busy", by, filters })
  const rows = chosen(28, filters)
  const optional = by === "campaign" || by === "version"
  const values = new Set(
    rows.flatMap((row) => valuesOf(row, by)).filter((value) => value || !optional),
  )
  expect(new Set(result.rows.map((row) => row.value))).toEqual(values)
  expect(result.groups).toBe(values.size)
  expectSame(result.total, byHand(rows))
  for (const { value, metrics } of result.rows)
    expectSame(metrics, byHand(rows.filter((row) => valuesOf(row, by).includes(value))))
  const visitors = result.rows.map((row) => row.metrics.visitors!)
  expect(visitors).toEqual(visitors.toSorted((a, b) => b - a))
})

test("a breakdown says how much the limit left out", async () => {
  const { rows, groups } = await client.breakdown({ project: "busy", by: "country", limit: 2 })
  expect([rows.length, groups]).toEqual([2, 4])
})

test("people agree with counting by hand, the last seen first", async () => {
  const { people, total } = await client.people({ project: "busy", limit: 20 })
  const rows = chosen(28)
  expect(total).toBe(new Set(rows.map((row) => row.personId)).size)
  expect(people).toHaveLength(20)
  for (const person of people) {
    const own = busy.filter((row) => row.personId === person.id && row.traffic === "real")
    expect(person.sessions).toBe(own.length)
    expect(Date.parse(person.lastSeen)).toBe(Math.max(...own.map((row) => row.endedAt.getTime())))
    expect(Date.parse(person.firstSeen)).toBe(
      Math.min(...own.map((row) => row.startedAt.getTime())),
    )
    expect(person.errors).toBe(own.reduce((sum, row) => sum + row.errors, 0))
  }
})

test("a project without a single event has empty numbers, not wrong ones", async () => {
  const result = await client.overview({ project: "empty", daily: true })
  expect(result).toMatchObject({ before: null, smallSample: true, lastEventAt: null, releases: [] })
  expect(result.metrics).toEqual({
    visitors: 0,
    active_users: 0,
    sessions: 0,
    bounce_rate: null,
    session_time: null,
    error_free_sessions: null,
  })
  expect(result.daily).toHaveLength(28)
  expect(await client.breakdown({ project: "empty", by: "page" })).toMatchObject({
    rows: [],
    groups: 0,
  })
  expect(await client.people({ project: "empty" })).toMatchObject({ people: [], total: 0 })
  expect(await client.online({ project: "empty" })).toEqual({ people: 0 })
})

test("a period that was not collected is missing, not zero", async () => {
  const result = await client.overview({ project: "new", daily: true })
  expect(result.before).toBeNull()
  expect(result.daily!.every((day) => day.before === null)).toBe(true)
  expect(result).toMatchObject({ smallSample: true, recognizesReturning: false })
})

test("releases are those of the period", async () => {
  const { releases, recognizesReturning } = await client.overview({ project: "busy" })
  expect(releases).toEqual([{ version: "1.0", day: "2026-12-03" }])
  expect(recognizesReturning).toBe(true)
})

test("days follow the clock when it changes", async () => {
  const at = (time: string) =>
    session("zone", { startedAt: new Date(time), personId: time, traffic: "real" })
  await db
    .insert(projects)
    .values({ id: "zone", name: "Zone", key: "4", domains: [], timeZone: "America/New_York" })
  await db
    .insert(sessions)
    .values([
      at("2026-11-01T03:59:00Z"),
      at("2026-11-01T04:00:00Z"),
      at("2026-11-02T04:59:00Z"),
      at("2026-11-02T05:00:00Z"),
    ])
  const { daily } = await client.overview({ project: "zone", period: "84d", daily: true })
  const visitors = Object.fromEntries(daily!.map(({ day, metrics }) => [day, metrics.visitors]))
  expect([visitors["2026-10-31"], visitors["2026-11-01"], visitors["2026-11-02"]]).toEqual([
    1, 2, 1,
  ])
})

test("only a real difference counts as more errors", async () => {
  await db
    .insert(projects)
    .values({ id: "errors", name: "Errors", key: "5", domains: [], timeZone: "UTC" })
  const group = (version: string, count: number, failing: number) =>
    Array.from({ length: count }, (_, i) =>
      session("errors", {
        version,
        personId: `${version} ${i}`,
        startedAt: new Date(now.getTime() - i * 1000),
        errors: i < failing ? 1 : 0,
        traffic: "real",
      }),
    )
  await db
    .insert(sessions)
    .values([...group("good", 1000, 20), ...group("bad", 200, 30), ...group("few", 5, 3)])
  const { rows } = await client.breakdown({ project: "errors", by: "version" })
  expect(rows.map((row) => [row.value, row.moreErrors, row.smallSample])).toEqual([
    ["good", false, false],
    ["bad", true, false],
    ["few", false, true],
  ])
})
