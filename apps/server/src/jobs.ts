import { and, eq, isNotNull, like, lt, sql } from "drizzle-orm"

import { DAY } from "./dates.ts"
import type { Db } from "./db/connect.ts"
import {
  batches,
  events,
  invitations,
  issues,
  people,
  projects,
  secrets,
  sessions,
  sourceMaps,
} from "./db/schema.ts"
import { sendAlerts } from "./errors/alerts.ts"

const KEPT = 3 * DAY
const MINUTE = 60_000

export async function forget(db: Db, now: Date) {
  const old = new Date(now.getTime() - KEPT)
  await db.delete(batches).where(lt(batches.receivedAt, old))
  await db.delete(secrets).where(and(like(secrets.name, "visitors %"), lt(secrets.createdAt, old)))
  await db.delete(invitations).where(lt(invitations.expiresAt, now))
  await db.delete(sourceMaps).where(sql`${sourceMaps.uploadedAt} < (
    select max(newer.uploaded_at) - interval '90 days' from ${sourceMaps} as newer
    where newer.project_id = ${sourceMaps.projectId}
  )`)

  const limited = await db.select().from(projects).where(isNotNull(projects.keepDays))
  for (const { id, keepDays } of limited) {
    const end = new Date(now.getTime() - keepDays! * DAY)
    await db.delete(sessions).where(and(eq(sessions.projectId, id), lt(sessions.endedAt, end)))
    await db.delete(events).where(and(eq(events.projectId, id), lt(events.at, end)))
    await db.delete(issues).where(and(eq(issues.projectId, id), lt(issues.lastSeenAt, end)))
    await db.delete(people).where(
      and(
        eq(people.projectId, id),
        lt(people.updatedAt, end),
        sql`not exists (select 1 from ${events}
          where ${events.projectId} = ${id} and ${events.personId} = ${people.id})`,
      ),
    )
  }
}

function repeat(every: number, run: () => Promise<void>) {
  let stopped = false
  let timer: Timer
  const next = async () => {
    await run().catch(console.error)
    if (!stopped) timer = setTimeout(next, every)
  }
  void next()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

export function startJobs(db: Db, url: string) {
  const jobs = [
    repeat(60 * MINUTE, () => forget(db, new Date())),
    repeat(MINUTE / 6, () => sendAlerts(db, url, new Date())),
  ]
  return () => {
    for (const stop of jobs) stop()
  }
}
