import { sql } from "drizzle-orm"

import type { Metrics } from "@openanalytics/contract"

export const SMALL_SAMPLE = 30

export type Measured = Metrics & { failed: number }

export const measures = sql.raw(`
  count(distinct person_id collate "C")::int as visitors,
  count(distinct person_id collate "C") filter (where identity = 'user' and actions > 0)::int as active_users,
  count(*)::int as sessions,
  avg((views <= 1 and actions = 0)::int)::float8 as bounce_rate,
  avg(seconds)::float8 as session_time,
  avg((errors = 0)::int)::float8 as error_free_sessions,
  count(*) filter (where errors > 0)::int as failed
`)

export const toMetrics = (row?: Measured): Metrics => ({
  visitors: row?.visitors ?? 0,
  active_users: row?.active_users ?? 0,
  sessions: row?.sessions ?? 0,
  bounce_rate: row?.bounce_rate ?? null,
  session_time: row?.session_time ?? null,
  error_free_sessions: row?.error_free_sessions ?? null,
})

const TWICE = 2
const STANDARD_ERRORS = 3.3

export function gathersErrors(part: Measured, all: Measured) {
  const count = part.sessions ?? 0
  const rest = (all.sessions ?? 0) - count
  if (!count || !rest) return false
  const here = part.failed / count
  const elsewhere = (all.failed - part.failed) / rest
  const overall = all.failed / (count + rest)
  const error = Math.sqrt(overall * (1 - overall) * (1 / count + 1 / rest))
  return here >= TWICE * elsewhere && here - elsewhere > STANDARD_ERRORS * error
}
