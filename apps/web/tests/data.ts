export type Session = {
  person: string
  signedIn: boolean
  start: number
  seconds: number
  pages: string[]
  actions: number
  failed: boolean
  source: string
  campaign: string
  country: string
  browser: string
  os: string
  device: string
  version: string
}

const DAY = 86_400_000
export const TIME_ZONE = "Asia/Seoul"
const OFFSET = 9 * 3_600_000
export const NOW = Date.parse("2026-12-23T18:00:00+09:00")
const HISTORY_DAYS = 200

export const dayOf = (time: number) => Math.floor((time + OFFSET) / DAY)
export const TODAY = dayOf(NOW)

export const releases = [
  { version: "2.2.0", day: TODAY - 200 },
  { version: "2.3.0", day: TODAY - 71 },
  { version: "2.4.0", day: TODAY - 16 },
]

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

function weigh<Key extends string>(weights: Partial<Record<Key, number>>, next: () => number) {
  const entries = Object.entries(weights) as [Key, number][]
  let rest = next() * entries.reduce((sum, [, weight]) => sum + weight, 0)
  return entries.find(([, weight]) => (rest -= weight) < 0)![0]
}

const systems = {
  Windows: { share: 27, device: "Desktop", browsers: { Chrome: 60, Edge: 28, Firefox: 12 } },
  macOS: { share: 24, device: "Desktop", browsers: { Chrome: 52, Safari: 38, Firefox: 10 } },
  iOS: { share: 26, device: "Mobile", browsers: { Safari: 88, Chrome: 12 } },
  Android: { share: 17, device: "Mobile", browsers: { Chrome: 68, "Samsung Internet": 32 } },
  iPadOS: { share: 3, device: "Tablet", browsers: { Safari: 100 } },
  Linux: { share: 3, device: "Desktop", browsers: { Firefox: 55, Chrome: 45 } },
}
const countries = { KR: 46, US: 21, JP: 12, DE: 7, GB: 5, CA: 4, FR: 3, BR: 2 }
const sources = {
  "google.com": 36,
  "": 25,
  "github.com": 12,
  "chatgpt.com": 10,
  "x.com": 9,
  "news.ycombinator.com": 5,
  "bing.com": 3,
}
const campaigns: Record<string, Record<string, number>> = {
  "x.com": { "": 40, launch_2_4: 35, year_end: 25 },
  "google.com": { "": 88, brand_search: 12 },
}
const landing = { "/": 58, "/pricing": 12, "/blog/why-we-built-this": 18, "/docs": 12 }
const site = {
  "/": 20,
  "/pricing": 34,
  "/docs": 26,
  "/changelog": 12,
  "/blog/why-we-built-this": 8,
}
const app = {
  "/today": 32,
  "/calendar": 21,
  "/inbox": 17,
  "/notes/:id": 16,
  "/search": 8,
  "/settings": 6,
}

function visits(seed: number, people: number, signsIn: number): Session[] {
  const next = random(seed)
  const pick = <Key extends string>(weights: Partial<Record<Key, number>>) => weigh(weights, next)
  const sessions: Session[] = []
  for (let n = 0; n < people; n++) {
    const os = pick(Object.fromEntries(Object.entries(systems).map(([k, v]) => [k, v.share])))
    const { device, browsers } = systems[os as keyof typeof systems]
    const browser = pick(browsers)
    const country = pick(countries)
    const id = Math.floor(next() * 36 ** 6)
      .toString(36)
      .padStart(6, "0")
    const joins = next() < signsIn
    const loyalty = next() ** 2
    const first = TODAY - HISTORY_DAYS + Math.floor(HISTORY_DAYS * next() ** 0.75)
    for (let day = first; day <= TODAY; day++) {
      const age = day - first
      const weekend = [0, 6].includes(new Date(day * DAY).getUTCDay())
      if (age && next() > loyalty * 0.6 * Math.exp(-age / 60) * (weekend ? 0.6 : 1)) continue
      const start = day * DAY - OFFSET + (7 + 16.5 * next()) * 3_600_000
      if (start > NOW) continue
      const signedIn = joins && (age > 0 || next() < 0.6)
      const source = age && next() < 0.7 ? "" : pick(sources)
      const pages: string[] = [signedIn && age ? pick(app) : pick(landing)]
      while (pages.length < 9 && next() < (signedIn ? 0.72 : 0.42))
        pages.push(signedIn ? pick(app) : pick(site))
      const actions = signedIn ? Math.floor(next() * 7) : next() < 0.18 ? 1 : 0
      const version = releases.findLast((release) => release.day <= day)!.version
      const brittle = version === "2.4.0" && browser === "Safari"
      sessions.push({
        person: signedIn ? `u_${id}` : `anon_${id}_${day - TODAY + HISTORY_DAYS}`,
        signedIn,
        start,
        seconds: Math.round(pages.length * (8 + 70 * next() ** 2) + actions * 9),
        pages,
        actions,
        failed: next() < (brittle ? 0.16 : 0.012) * (signedIn ? 1.4 : 0.5),
        source,
        campaign: source in campaigns ? pick(campaigns[source]) : "",
        country,
        browser,
        os,
        device,
        version,
      })
    }
  }
  const today = sessions.filter((session) => dayOf(session.start) === TODAY)
  for (const session of today.filter((_, i) => i % 30 === 0)) {
    session.start = NOW - next() * 240_000
    session.version = releases.at(-1)!.version
  }
  return sessions.sort((a, b) => a.start - b.start)
}

type Happening = {
  at: number
  name: string
  path: string
  seconds: number
  properties: Record<string, unknown>
  issue?: keyof typeof issues
}

const frame = (name: string, file: string, line: number, library = false) => ({
  function: name,
  file,
  line,
  column: 11,
  library,
})

export const issues = {
  items: {
    status: "open",
    returned: false,
    type: "TypeError",
    message: "undefined is not an object (evaluating 'items.at(-1).id')",
    mapped: true,
    frames: [
      frame("sortItems", "node_modules/list-kit/sort.js", 88, true),
      {
        ...frame("ItemStore.last", "src/items/item-store.ts", 42),
        code: {
          from: 40,
          lines: [
            "  last() {",
            "    const items = this.sorted()",
            "    return items.at(-1).id",
            "  }",
            "",
          ],
        },
      },
      frame("Today.render", "src/pages/today.tsx", 118),
    ],
  },
  sync: {
    status: "open",
    returned: true,
    type: "SyncConflictError",
    message: "Server version is newer",
    mapped: false,
    frames: [frame("t", "/assets/index-B7xk2.js", 1), frame("n", "/assets/index-B7xk2.js", 1)],
  },
  long: {
    status: "open",
    returned: false,
    type: "AnErrorWithANameThatSomebodyWroteWithoutThinkingOfAListThisNarrowOrAPhone",
    message: `Failed to parse ${"a-very-long-value-without-a-space".repeat(12)}`,
    mapped: true,
    frames: [],
  },
  quota: {
    status: "resolved",
    returned: false,
    type: "QuotaExceededError",
    message: "The quota has been exceeded.",
    mapped: true,
    frames: [frame("save", "src/cache.ts", 12)],
  },
} as const

const reactions = { click: 60, item_created: 26, checkout_started: 9, order_placed: 5 }

function happeningsOf(session: Session, next: () => number): Happening[] {
  const { start, pages, actions, failed, seconds, os, signedIn } = session
  const length = Math.min(seconds * 1000, NOW - start)
  const at = (part: number) => Math.round(start + length * part)
  const seen = pages.map((path, i): Happening => ({
    at: at(i / pages.length),
    name: "page_view",
    path,
    seconds: 0,
    properties: { title: path },
  }))
  const pageAt = (time: number) => seen.findLast((page) => page.at <= time)!.path
  const did = Array.from({ length: actions }, (): Happening => {
    const time = at(next())
    const name = signedIn ? weigh(reactions, next) : "click"
    return {
      at: time,
      name,
      path: pageAt(time),
      seconds: 0,
      properties: {
        click: { text: next() < 0.3 ? "Buy" : "Learn more" },
        item_created: { kind: next() < 0.5 ? "task" : "note" },
        checkout_started: { plan: "pro" },
        order_placed: { plan: "pro", amount: 12_000 + Math.floor(next() * 4) * 1000 },
      }[name],
    }
  })
  const measured = {
    LCP: 900 + next() * (os === "Android" ? 5000 : 2000),
    INP: next() * 300,
    CLS: 0.02,
  }
  const speed = Object.entries(measured).map(([metric, value]): Happening => ({
    at: at(0.1),
    name: "web_speed",
    path: pages[0],
    seconds: 0,
    properties: { metric, value },
  }))
  const issue = weigh({ items: 60, sync: 25, long: 5, quota: 10 }, next)
  const { type, message, mapped, frames } = issues[issue]
  const broke: Happening = {
    at: at(0.9),
    name: "error",
    path: pageAt(at(0.9)),
    seconds: 0,
    properties: { type, message, mapped, frames, handled: issue === "sync", orderId: "A-10" },
    issue,
  }
  return [...seen, ...speed, ...did, ...(failed ? [broke] : [])]
}

const LONG = "a-title-that-somebody-wrote-without-thinking-of-a-list-this-narrow"

const manyPages = (): Session[] =>
  Array.from({ length: 3000 }, (_, i) => ({
    person: `anon_${i}`,
    signedIn: false,
    start: NOW - i * 600_000,
    seconds: 4000 + i,
    pages: [`/${LONG}/${i}`],
    actions: 1,
    failed: false,
    source: `${LONG}-${i % 400}.example`,
    campaign: "",
    country: "",
    browser: "",
    os: "",
    device: "",
    version: "",
  }))

const firstDay = (): Session[] =>
  visits(20261223, 7200, 0.55)
    .filter(({ start }) => dayOf(start) === TODAY)
    .slice(0, 3)

export const projects = [
  { id: "my-app", name: "My app" },
  { id: "website", name: "Website" },
  { id: "landing-page", name: "Landing page" },
  { id: "first-day", name: "First day" },
  { id: "many-pages", name: "Many pages, and a name that is much longer than the space there is" },
]

export const sessionsOf: Record<string, Session[]> = {
  "my-app": visits(20261223, 7200, 0.55),
  website: visits(7, 2600, 0),
  "landing-page": [],
  "first-day": firstDay(),
  "many-pages": manyPages(),
}

export const happenedIn = (days: number) =>
  historyOf("my-app").flatMap(({ visit, happened }) =>
    happened
      .filter(({ at }) => dayOf(at) > TODAY - days)
      .map((event) => ({ ...event, person: visit.person, browser: visit.browser })),
  )

export const historyOf = (project: string) => {
  const next = random(sessionsOf[project].length)
  return sessionsOf[project].map((visit) => ({ visit, happened: happeningsOf(visit, next) }))
}
