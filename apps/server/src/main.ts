import { z } from "zod"

import { createApp } from "./app.ts"
import { connect } from "./db/connect.ts"
import { startJobs } from "./jobs.ts"

const settings = z
  .object({
    DATABASE_URL: z.string().default("postgres://postgres:postgres@127.0.0.1:5433/openanalytics"),
    PUBLIC_URL: z
      .url()
      .default("http://localhost:3000")
      .transform((url) => new URL(url).origin),
    PORT: z.coerce.number().default(3000),
    PROXIES: z.coerce.number().int().min(0).default(0),
    ADDRESS_HEADER: z.string().optional(),
  })
  .parse(process.env)

const { db, close } = await connect(settings.DATABASE_URL)
const { server, setupLink } = await createApp({
  db,
  url: settings.PUBLIC_URL,
  port: settings.PORT,
  proxies: { count: settings.PROXIES, header: settings.ADDRESS_HEADER },
})
const stopJobs = startJobs(db, settings.PUBLIC_URL)

console.log(`OpenAnalytics is at ${settings.PUBLIC_URL}`)
if (setupLink) console.log(`Create the first account: ${setupLink}`)

async function stop() {
  stopJobs()
  await server.stop()
  await close()
  process.exit()
}
process.on("SIGTERM", stop)
process.on("SIGINT", stop)
