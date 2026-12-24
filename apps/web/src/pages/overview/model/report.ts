import { type MetricId, type Metrics, metrics } from "@/shared/api"

export type Overview = {
  from: string
  to: string
  timeZone: string
  metrics: Metrics
  before: Metrics | null
  daily?: { day: string; metrics: Metrics; before: Metrics | null }[]
  releases: { version: string; day: string }[]
  smallSample: boolean
  recognizesReturning: boolean
}

export const formats = {
  visitors: "count",
  active_users: "count",
  sessions: "count",
  bounce_rate: "percent",
  session_time: "duration",
  error_free_sessions: "percent",
} as const satisfies Record<MetricId, string>

export const rateFor = (chosen: MetricId) =>
  formats[chosen] === "count" ? "error_free_sessions" : chosen

function plain(id: MetricId, value: number | null) {
  if (value === null) return "unknown"
  if (formats[id] === "percent") return `${(value * 100).toFixed(1)}%`
  return formats[id] === "duration" ? `${Math.round(value)}s` : String(value)
}

export function report(
  { from, to, timeZone, metrics: now, before, smallSample, recognizesReturning }: Overview,
  project: string,
  filters: Record<string, string>,
  link: string,
) {
  return [
    `# ${project}: overview`,
    "",
    `- Period: ${from} to ${to} (${timeZone}), today is still in progress`,
    `- Filters: ${Object.keys(filters).length ? JSON.stringify(filters) : "none"}`,
    `- Link: ${link}`,
    ...(recognizesReturning
      ? []
      : ["- Visitors who are not signed in count once per day, not once per period"]),
    ...(smallSample ? ["- Fewer than 30 people, so rates and changes say little"] : []),
    "",
    `| Metric | This period | Period before |`,
    "|---|---|---|",
    ...metrics.map(
      (id) => `| ${id} | ${plain(id, now[id])} | ${plain(id, before?.[id] ?? null)} |`,
    ),
    "",
  ].join("\n")
}
