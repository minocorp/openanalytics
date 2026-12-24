import { createRouterClient } from "@orpc/server"
import { sql } from "drizzle-orm"

import { createApp } from "./src/app.ts"
import { projects } from "./src/db/schema.ts"
import { router } from "./src/router.ts"
import { CHROME, temporaryDatabase } from "./tests/setup.ts"

const SESSIONS = Number(process.argv[2] ?? 1_000_000)
const { db, close } = await temporaryDatabase()

await db
  .insert(projects)
  .values({ id: "big", name: "Big", key: "big", domains: [], timeZone: "Asia/Seoul" })
await db.execute(sql`
  insert into sessions
  select
    'big', 'p' || md5((i % (${SESSIONS}::int / 3))::text), at, at + interval '3 minutes',
    i * 7 % 600, 1 + i % 4, i % 3, (i % 50 = 0)::int,
    array['/' || i % 40, '/b' || i % 900], '/' || i % 40, '/b' || i % 900,
    case when i % 3 = 0 then 'user' else 'day' end, 'real',
    (array['', 'google.com', 'x.com', 'github.com'])[1 + i % 4], '',
    (array['KR', 'US', 'JP', 'DE'])[1 + i / 3 % 4],
    (array['Chrome', 'Safari', 'Firefox'])[1 + i / 7 % 3],
    (array['macOS', 'iOS', 'Windows'])[1 + i / 5 % 3],
    (array['Desktop', 'Mobile'])[1 + i % 2], '1.' || i / 600000
  from (
    select i, now() - i * interval '84 days' / ${SESSIONS}::int as at
    from generate_series(1, ${SESSIONS}::int) as i
  ) as visits
`)
await db.execute(sql`
  insert into issues (project_id, fingerprint, type, message, first_seen_at, last_seen_at, first_version, last_version)
  select 'big', i::text, 'TypeError', 'Error ' || i, now() - interval '80 days', now(), '1.0', '1.1'
  from generate_series(1, 200) as i
`)
await db.execute(sql`
  insert into events
  select
    project_id, person_id, gen_random_uuid(), started_at + n * interval '30 seconds',
    case when n < 3 then 'page_view' when errors = 1 and n = 5 then 'error'
      else (array['click', 'web_speed', 'signup', 'order'])[1 + (seconds + n) % 4] end,
    case when n < 3 then '/' || (seconds + n * 7) % 40 else entry_page end, 0,
    case (seconds + n) % 4
      when 1 then jsonb_build_object('metric', 'LCP', 'value', 900 + seconds * 3)
      when 3 then jsonb_build_object('amount', seconds, 'plan', case when seconds % 3 = 0 then 'pro' else 'free' end)
      else jsonb_build_object('text', 'Button ' || seconds % 30) end,
    case when errors = 1 and n = 5 then 1 + seconds % 200 end,
    identity, traffic, source, campaign, country, browser, os, device, version
  from sessions cross join generate_series(0, 5) as n
`)
await db.execute(sql`vacuum analyze sessions`)
await db.execute(sql`vacuum analyze events`)

const app = await createApp({ db, url: "http://localhost", port: 0, proxies: { count: 1 } })
const client = createRouterClient(router, {
  context: {
    db,
    auth: app.auth,
    url: "http://localhost",
    now: () => new Date(),
    access: { userId: "me", projectId: null, canWrite: true, isAdmin: true },
  },
})

async function time(name: string, run: () => Promise<unknown>) {
  const start = performance.now()
  await run()
  console.log(name.padEnd(24), `${Math.round(performance.now() - start)} ms`)
}

const project = "big"
console.log(
  `${SESSIONS.toLocaleString()} sessions, ${(SESSIONS * 6).toLocaleString()} events in 12 weeks`,
)
await time("overview, 4 weeks", () => client.overview({ project, daily: true }))
await time("overview, one country", () =>
  client.overview({ project, daily: true, filters: { country: "KR" } }),
)
await time("overview, 12 weeks", () => client.overview({ project, period: "84d", daily: true }))
await time("pages, 4 weeks", () => client.breakdown({ project, by: "page" }))
await time("people, 4 weeks", () => client.people({ project }))
await time("the whole page", () =>
  Promise.all([
    client.overview({ project, daily: true }),
    client.people({ project }),
    client.online({ project }),
    ...(["page", "source", "country", "browser"] as const).map((by) =>
      client.breakdown({ project, by }),
    ),
  ]),
)
await time("trend of a page", () => client.trend({ project, actions: ["/1"] }))
await time("trend, split by country", () =>
  client.trend({ project, actions: ["signup"], by: "country" }),
)
await time("funnel of 3 steps", () =>
  client.funnel({ project, steps: ["/1", "signup", "order?plan=pro"] }),
)
await time("funnel, one country", () =>
  client.funnel({ project, steps: ["/1", "signup", "order"], filters: { country: "KR" } }),
)
await time("funnel, 12 weeks", () =>
  client.funnel({ project, steps: ["/*", "signup", "order"], period: "84d" }),
)
await time("retention, 12 weeks", () => client.retention({ project, period: "84d" }))
await time("retention of signup", () =>
  client.retention({ project, first: "signup", back: "order" }),
)
await time("paths around a page", () => client.paths({ project, action: "/1" }))
await time("speed", () => client.speed({ project }))
await time("errors", () => client.errors({ project }))
await time("one error", () => client.error({ project, error: 7 }))
await time("people who stopped", () =>
  client.people({ project, did: ["/1", "signup"], stopped: true }),
)
await time("latest events", () => client.events({ project }))
await time("latest of an event", () => client.events({ project, action: "order?plan=pro" }))
await time("describe", () => client.describe({ project }))

const SECONDS = 5
let accepted = 0
const until = performance.now() + SECONDS * 1000
await Promise.all(
  Array.from({ length: 64 }, async (_, sender) => {
    for (let i = 0; performance.now() < until; i++) {
      const { status } = await fetch(new URL("/e", app.server.url), {
        method: "POST",
        headers: { "user-agent": CHROME, "x-forwarded-for": `10.${sender}.${i >> 8}.${i & 255}` },
        body: JSON.stringify({
          key: "big",
          id: crypto.randomUUID(),
          visit: crypto.randomUUID(),
          events: Array.from({ length: 10 }, (_, n) => ({
            name: n ? "click" : "page_view",
            ago: 10_000 - n * 1000,
            path: "/",
          })),
        }),
      })
      if (status === 200) accepted++
    }
  }),
)
console.log("ingest".padEnd(24), `${Math.round((accepted * 10) / SECONDS)} events a second`)

await app.server.stop(true)
await close()
