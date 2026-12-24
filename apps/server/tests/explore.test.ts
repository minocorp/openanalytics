import { expect, test } from "bun:test"

import type { Filters, Selection } from "@openanalytics/contract"
import { automatic } from "@openanalytics/contract/ingest"

import { dateIn, DAY, plusDays } from "../src/dates.ts"
import { events, people, projects, sessions } from "../src/db/schema.ts"
import { rebuildSessions } from "../src/ingest/sessions.ts"
import { testClient, testDatabase } from "./setup.ts"

type Event = typeof events.$inferInsert
type Session = typeof sessions.$inferSelect

const ZONE = "America/New_York"
const now = new Date("2026-12-23T09:00:00Z")
const db = await testDatabase()
const client = testClient(db, () => now)

let seed = 11
const random = () => {
  seed = (seed * 16_807) % 2_147_483_647
  return seed / 2_147_483_647
}
const pick = <T>(items: readonly T[]) => items[Math.floor(random() ** 1.5 * items.length)]

const COUNTRIES = ["KR", "US", "JP", "DE", "FR", "GB", "BR"]
const kinds: (() => Pick<Event, "name" | "path" | "properties">)[] = [
  () => ({
    name: "page_view",
    path: pick(["/", "/pricing", "/docs/a", "/docs/b"]),
    properties: {},
  }),
  () => ({ name: "click", path: "/", properties: { text: pick(["Buy", "More"]) } }),
  () => ({ name: "signup", path: "/pricing", properties: {} }),
  () => ({
    name: "order",
    path: "/pricing",
    properties: { amount: pick([10, 25.5, 99, "free"]), plan: pick(["pro", "team"]) },
  }),
]

const all: Event[] = []
for (let i = 0; i < 260; i++) {
  const identity = (["user", "device", "day"] as const)[i % 3]
  const country = pick(COUNTRIES)
  for (let visit = 0; visit < 1 + random() * 5; visit++) {
    let at = now.getTime() - Math.floor(random() * 45 * DAY)
    const about = {
      country: random() < 0.8 ? country : pick(COUNTRIES),
      visitId: crypto.randomUUID(),
    }
    for (let n = 0; n < 1 + random() * 8 && at <= now.getTime(); n++) {
      at += 1 + Math.floor(random() * 8 * 60_000)
      all.push({
        projectId: "busy",
        personId: `p${i}`,
        at: new Date(at),
        seconds: 0,
        ...pick(kinds)(),
        identity,
        traffic: i % 20 ? "real" : "bot",
        source: "",
        campaign: "",
        browser: "Chrome",
        os: "macOS",
        device: "Desktop",
        version: "",
        ...about,
      })
    }
  }
}
await db
  .insert(projects)
  .values(["busy", "empty"].map((id) => ({ id, name: id, key: id, domains: [], timeZone: ZONE })))
await db.insert(events).values(all)
await db.insert(people).values(
  Array.from({ length: 260 }, (_, i) => ({
    projectId: "busy",
    id: `p${i}`,
    properties: { plan: i % 2 ? "pro" : "free", seats: i % 4 },
    updatedAt: now,
  })),
)
const everything = { from: new Date(0), to: now }
await Promise.all(
  [...new Set(all.map(({ personId }) => personId))].map((id) =>
    db.transaction((tx) => rebuildSessions(tx, "busy", id, everything)),
  ),
)
const visits = await db.select().from(sessions)

const real = all
  .filter(({ traffic, at }) => traffic === "real" && at <= now)
  .toSorted((a, b) => a.at.getTime() - b.at.getTime())
const known = new Map<number, string>()
const dayOf = (at: Date) => {
  const day = known.get(at.getTime()) ?? dateIn(ZONE, at)
  known.set(at.getTime(), day)
  return day
}
const today = dayOf(now)
const visitsOf = Map.groupBy(visits, ({ personId }) => personId)
const visitOf = new Map(
  real.map((event) => [
    event,
    visitsOf
      .get(event.personId)!
      .find(({ startedAt, endedAt }) => startedAt <= event.at && event.at <= endedAt)!,
  ]),
)

const isAction = (event: Event, action: string) => {
  const [name, query] = action.split("?")
  const wanted = [...new URLSearchParams(query)]
  const properties = event.properties as Record<string, unknown>
  if (!wanted.every(([key, value]) => String(properties[key]) === value)) return false
  if (!name.startsWith("/")) return event.name === name
  if (event.name !== "page_view") return false
  return name.endsWith("*") ? event.path.startsWith(name.slice(0, -1)) : event.path === name
}
const isIn = ({ country }: Session, filters: Filters) =>
  filters.country === undefined || country === filters.country
const during = (days: number, filters: Filters = {}) =>
  real.filter(
    (event) => dayOf(event.at) >= plusDays(today, 1 - days) && isIn(visitOf.get(event)!, filters),
  )
const persons = (rows: Event[]) => new Set(rows.map(({ personId }) => personId)).size
const median = (numbers: number[]) => {
  if (!numbers.length) return null
  const sorted = numbers.toSorted((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}

const filterCases: Filters[] = [{}, { country: "KR" }, { country: "nowhere" }]
const actionCases = ["/", "/docs/*", "signup", "click?text=Buy", "order?plan=pro", "never"]

test.each(filterCases)("a trend agrees with counting by hand: %j", async (filters) => {
  for (const unit of ["day", "week", "hour"] as const) {
    const { times, series } = await client.trend({
      project: "busy",
      actions: actionCases.slice(1),
      filters,
      unit,
    })
    expect(times).toHaveLength(unit === "day" ? 28 : unit === "week" ? 4 : 28 * 24 - 19)
    const starts = times.map((time) => Date.parse(time))
    const indexOf = (at: Date) => {
      const moment = unit === "hour" ? at.getTime() : Date.parse(dayOf(at))
      return starts.findLastIndex((start) => start <= moment)
    }
    for (const { action, total, points } of series) {
      const rows = during(28, filters).filter((event) => isAction(event, action))
      expect(total).toBe(persons(rows))
      const at = Map.groupBy(rows, (event) => indexOf(event.at))
      expect(points).toEqual(times.map((_, i) => persons(at.get(i) ?? [])))
    }
  }
})

test("a trend adds up a property, and leaves out what is not a number", async () => {
  const rows = during(28).filter(({ name }) => name === "order")
  const amounts = rows
    .map(({ properties }) => (properties as { amount: unknown }).amount)
    .filter((amount) => typeof amount === "number")
  const total = amounts.reduce((sum, amount) => sum + amount, 0)
  const ask = async (measure: "times" | "sum" | "average") =>
    (await client.trend({ project: "busy", actions: ["order"], measure, property: "amount" }))
      .series[0].total
  expect(await ask("times")).toBe(rows.length)
  expect(await ask("sum")).toBeCloseTo(total, 6)
  expect(await ask("average")).toBeCloseTo(total / amounts.length, 6)
  await expect(
    client.trend({ project: "busy", actions: ["order"], measure: "sum" }),
  ).rejects.toThrow()
})

test("a split shows the five most common values and the rest", async () => {
  const { series } = await client.trend({ project: "busy", actions: ["/"], by: "country" })
  expect(series).toHaveLength(6)
  const rows = during(28).filter((event) => isAction(event, "/"))
  const named = series.slice(0, 5).map(({ value }) => value!)
  for (const { value, total } of series)
    expect(total).toBe(
      persons(
        rows.filter((event) => {
          const { country } = visitOf.get(event)!
          return value === null ? !named.includes(country) : country === value
        }),
      ),
    )
  expect(series.at(-1)!.value).toBeNull()
})

function funnelByHand(steps: string[], within: number, filters: Filters) {
  const byPerson = Map.groupBy(during(28), ({ personId }) => personId)
  return [...byPerson.values()].flatMap((rows) => {
    const starts = rows.filter(
      (event) => isAction(event, steps[0]) && isIn(visitOf.get(event)!, filters),
    )
    if (!starts.length) return []
    let reached = 1
    for (const start of starts) {
      let last = start.at.getTime()
      let done = 1
      for (const event of rows) {
        const at = event.at.getTime()
        if (at <= last || at - start.at.getTime() > within * DAY || !steps[done]) continue
        if (!isAction(event, steps[done])) continue
        last = at
        done++
      }
      reached = Math.max(reached, done)
    }
    return [reached]
  })
}

const funnels: [string[], number, Filters][] = [
  [["/", "signup", "order"], 14, {}],
  [["/", "signup", "order"], 1, {}],
  [["/docs/*", "/pricing", "click?text=Buy", "order?plan=pro"], 7, { country: "KR" }],
  [["/", "/"], 14, {}],
  [["never", "/"], 14, {}],
]
test.each(funnels)(
  "the funnel %j within %d days agrees by hand",
  async (steps, within, filters) => {
    const { series } = await client.funnel({ project: "busy", steps, within, filters })
    const reached = funnelByHand(steps, within, filters)
    expect(series).toHaveLength(1)
    expect(series[0].people).toEqual(
      steps.map((_, i) => reached.filter((count) => count > i).length),
    )
    expect(series[0].seconds[0]).toBeNull()
    for (const [i, seconds] of series[0].seconds.entries())
      if (i) expect(seconds === null).toBe(series[0].people[i] === 0)
  },
)

test("the time between two steps is the median", async () => {
  const { series } = await client.funnel({ project: "busy", steps: ["/", "signup"] })
  const byPerson = Map.groupBy(during(28), ({ personId }) => personId)
  const took = [...byPerson.values()].flatMap((rows) => {
    for (const event of rows.filter(({ name }) => name === "signup")) {
      const start = rows.findLast((row) => isAction(row, "/") && row.at < event.at)
      if (start && event.at.getTime() - start.at.getTime() <= 14 * DAY)
        return [(event.at.getTime() - start.at.getTime()) / 1000]
    }
    return []
  })
  expect(series[0].seconds[1]).toBeCloseTo(median(took)!, 3)
})

test("a split funnel divides everyone", async () => {
  const { series } = await client.funnel({
    project: "busy",
    steps: ["/", "signup"],
    by: "country",
  })
  expect(series[0].value).toBeUndefined()
  expect(series).toHaveLength(7)
  for (const step of [0, 1])
    expect(series.slice(1).reduce((sum, { people }) => sum + people[step], 0)).toBe(
      series[0].people[step],
    )
})

test.each([
  ["84d", {}, undefined, undefined],
  ["28d", {}, undefined, undefined],
  ["7d", {}, undefined, undefined],
  ["28d", { country: "KR" }, undefined, undefined],
  ["28d", {}, "signup", "order"],
  ["28d", { country: "KR" }, "/", undefined],
] as const)("retention over %s with %j agrees by hand", async (period, filters, first, back) => {
  const days = Number.parseInt(period, 10)
  const length = days === 7 ? 1 : 7
  const from = plusDays(today, 1 - days)
  const known = real.filter(({ identity }) => identity !== "day")
  const unitOf = (at: Date) =>
    Math.floor((Date.parse(dayOf(at)) - Date.parse(from)) / (length * DAY))
  const doneBy = (action?: string) =>
    Map.groupBy(
      action
        ? known
            .filter((event) => isAction(event, action))
            .map((event) => ({ id: event.personId, at: event.at, visit: visitOf.get(event)! }))
        : visits
            .filter(({ traffic, identity }) => traffic === "real" && identity !== "day")
            .map((visit) => ({ id: visit.personId, at: visit.startedAt, visit })),
      ({ id }) => id,
    )
  const [starts, returns] = [doneBy(first), doneBy(back)]
  const units = days / length
  const cohorts = Array.from({ length: units }, () => [] as string[])
  for (const [id, rows] of starts) {
    const [begun] = rows.toSorted((a, b) => a.at.getTime() - b.at.getTime())
    if (unitOf(begun.at) >= 0 && isIn(begun.visit, filters)) cohorts[unitOf(begun.at)].push(id)
  }
  const result = await client.retention({ project: "busy", period, filters, first, back })
  expect(result.unit).toBe(length === 1 ? "day" : "week")
  expect(result.cohorts).toEqual(
    cohorts.map((ids, cohort) => ({
      from: plusDays(from, cohort * length),
      people: ids.length,
      returned: Array.from({ length: units - 1 - cohort }, (_, i) => {
        const unit = cohort + i + 1
        if (unit === units - 1) return null
        return ids.filter((id) => returns.get(id)?.some(({ at }) => unitOf(at) === unit)).length
      }),
    })),
  )
})

test.each(["/pricing", "signup", "click?text=Buy", "never"])(
  "what happens around %s agrees by hand",
  async (action) => {
    const result = await client.paths({ project: "busy", action, limit: 100 })
    const label = ({ name, path }: Event) => (name === "page_view" ? path : name)
    const seen = {
      before: new Map<string | null, Event[]>(),
      after: new Map<string | null, Event[]>(),
    }
    const hits: Event[] = []
    const inVisits = Map.groupBy(during(28), (event) => visitOf.get(event)!)
    for (const visit of inVisits.keys()) {
      const steps = real
        .filter((event) => visitOf.get(event) === visit)
        .filter(
          (event) =>
            event.name === "page_view" ||
            !(automatic as readonly string[]).includes(event.name) ||
            isAction(event, action),
        )
      for (const [i, step] of steps.entries()) {
        if (!isAction(step, action)) continue
        hits.push(step)
        for (const [side, next] of [
          ["before", steps[i - 1]],
          ["after", steps[i + 1]],
        ] as const) {
          const key = next ? label(next) : null
          seen[side].set(key, [...(seen[side].get(key) ?? []), step])
        }
      }
    }
    expect([result.times, result.people]).toEqual([hits.length, persons(hits)])
    for (const side of ["before", "after"] as const) {
      const rows = new Map(result[side].map((step) => [step.action, [step.times, step.people]]))
      expect(rows).toEqual(
        new Map([...seen[side]].map(([key, own]) => [key, [own.length, persons(own)]])),
      )
    }
  },
)

const choose = async (selection: Partial<Selection>) =>
  new Set(
    (await client.people({ project: "busy", limit: 200, ...selection })).people.map(({ id }) => id),
  )

test("people can be chosen by what they did, did not do, and are", async () => {
  const chosen = during(28)
  const byPerson = Map.groupBy(chosen, ({ personId }) => personId)
  const lastSeen = (id: string) =>
    Math.max(
      ...visits
        .filter(({ personId, traffic }) => personId === id && traffic === "real")
        .map(({ endedAt }) => endedAt.getTime()),
    )
  const who = (test: (rows: Event[], id: string) => boolean) =>
    new Set([...byPerson].filter(([id, rows]) => test(rows, id)).map(([id]) => id))
  const did = (rows: Event[], action: string) => rows.some((event) => isAction(event, action))

  expect(await choose({ did: ["signup"] })).toEqual(who((rows) => did(rows, "signup")))
  expect(await choose({ properties: { plan: "pro", seats: "1" }, did: ["/"] })).toEqual(
    who((rows, id) => did(rows, "/") && Number(id.slice(1)) % 4 === 1),
  )
  expect(await choose({ did: ["order"], away: 7 })).toEqual(
    who((rows, id) => did(rows, "order") && lastSeen(id) < now.getTime() - 7 * DAY),
  )
  const both = await choose({ did: ["/", "signup"] })
  const { series } = await client.funnel({ project: "busy", steps: ["/", "signup"] })
  expect(both.size).toBe(series[0].people[1])
  const dropped = await choose({ did: ["/", "signup"], stopped: true })
  expect(dropped.size).toBe(series[0].people[0] - series[0].people[1])
  expect([...dropped].some((id) => both.has(id))).toBe(false)
})

test("a saved group works as a filter everywhere", async () => {
  const selection = { did: ["order?plan=pro"], filters: { country: "KR" } }
  const { id } = await client.saveGroup({ project: "busy", name: "Pro buyers", selection })
  expect(id).toBe("pro-buyers")
  const filters = { group: id }
  const { total } = await client.people({ project: "busy", ...selection })
  expect(total).toBeGreaterThan(3)
  const overview = await client.overview({ project: "busy", filters })
  expect(overview.metrics.visitors).toBe(total)
  const trend = await client.trend({ project: "busy", filters, actions: ["order?plan=pro"] })
  expect(trend.series[0].total).toBe(total)
  const { groups } = await client.groups({ project: "busy" })
  expect(groups).toMatchObject([{ id, name: "Pro buyers" }])
  await client.deleteGroup({ project: "busy", group: id })
  await expect(client.overview({ project: "busy", filters })).rejects.toThrow("There is no group")
})

test("a person's visits come in pages, the latest first", async () => {
  const own = visits
    .filter(({ personId }) => personId === "p1")
    .toSorted((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
  const seen = []
  for (let before: string | undefined; ; before = seen.at(-1)!.startedAt) {
    const page = await client.person({ project: "busy", person: "p1", before, limit: 1 })
    expect(page).toMatchObject({ id: "p1", sessions: own.length, properties: { plan: "pro" } })
    seen.push(...page.visits)
    if (!page.more) break
  }
  expect(seen.map(({ startedAt }) => startedAt)).toEqual(own.map((v) => v.startedAt.toISOString()))
  expect(seen.flatMap((visit) => visit.events)).toHaveLength(
    all.filter(({ personId, at }) => personId === "p1" && at <= now).length,
  )
  await expect(client.person({ project: "busy", person: "nobody" })).rejects.toThrow("no person")
})

test("events come in pages without losing any", async () => {
  const wanted = real.filter((event) => isAction(event, "order"))
  let count = 0
  for (let before: string | undefined; ;) {
    const { events } = await client.events({
      project: "busy",
      period: "84d",
      action: "order",
      before,
      limit: 50,
    })
    count += events.length
    before = events.at(-1)?.at
    if (!before) break
  }
  expect(count).toBe(wanted.length)
  const { events: some } = await client.events({ project: "busy", filters: { country: "KR" } })
  expect(some.length).toBe(50)
  const { events: bots } = await client.events({ project: "busy", traffic: "bot" })
  expect(bots.length).toBeGreaterThan(0)
})

test("the events describe themselves, and people add what they mean", async () => {
  await client.describeEvent({ project: "busy", event: "order", description: "Someone paid" })
  await client.describeEvent({ project: "busy", event: "planned", description: "Not sent yet" })
  const { events } = await client.describe({ project: "busy" })
  const recent = all.filter(({ at }) => at.getTime() >= now.getTime() - 28 * DAY)
  const order = events.find(({ name }) => name === "order")!
  expect(order).toMatchObject({ description: "Someone paid", automatic: false })
  expect(order.times).toBe(
    recent.filter(({ name, traffic }) => name === "order" && traffic === "real").length,
  )
  expect(order.properties.map(({ name, type }) => [name, type])).toEqual([
    ["amount", "number"],
    ["plan", "string"],
  ])
  expect(events.find(({ name }) => name === "click")!.automatic).toBe(true)
  expect(events.find(({ name }) => name === "planned")).toMatchObject({ times: 0, lastAt: null })
})

test("an empty project has empty answers", async () => {
  const project = "empty"
  const { series } = await client.trend({
    project,
    actions: ["/"],
    measure: "average",
    property: "x",
  })
  expect(series).toMatchObject([{ total: null }])
  expect((await client.trend({ project, actions: ["/"], by: "country" })).series).toEqual([])
  expect((await client.funnel({ project, steps: ["/", "a"], by: "os" })).series).toEqual([
    { people: [0, 0], seconds: [null, null] },
  ])
  const { cohorts } = await client.retention({ project })
  expect(cohorts.map(({ people }) => people)).toEqual([0, 0, 0, 0])
  expect(await client.paths({ project, action: "/" })).toMatchObject({ times: 0, before: [] })
  expect(await client.people({ project })).toMatchObject({ total: 0, people: [] })
  expect((await client.speed({ project })).total).toMatchObject({ views: 0, lcp: null })
  expect((await client.errors({ project })).errors).toEqual([])
  expect((await client.events({ project })).events).toEqual([])
  expect((await client.describe({ project })).events).toEqual([])
})
