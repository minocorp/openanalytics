import { z } from "zod"

export const periods = ["7d", "28d", "84d"] as const
export type Period = (typeof periods)[number]

export const properties = [
  "page",
  "entry_page",
  "exit_page",
  "source",
  "campaign",
  "country",
  "browser",
  "os",
  "device",
  "version",
] as const
export type Property = (typeof properties)[number]

export const metrics = [
  "visitors",
  "active_users",
  "sessions",
  "bounce_rate",
  "session_time",
  "error_free_sessions",
] as const
export type MetricId = (typeof metrics)[number]

const value = z.string().max(2000).optional()

export const Filters = z
  .object({
    page: value,
    entry_page: value,
    exit_page: value,
    source: value,
    campaign: value,
    country: value,
    browser: value,
    os: value,
    device: value,
    version: value,
    group: value.describe("Only the people of a saved group, by its id"),
  } satisfies Record<Property | "group", typeof value>)
  .strict()
export type Filters = z.infer<typeof Filters>

export const Action = z
  .string()
  .min(1)
  .max(500)
  .describe(
    "A page like /pricing or /blog/*, or the name of an event. Add ?property=value to match its properties: click?text=Buy",
  )

export const Within = z
  .number()
  .int()
  .min(1)
  .max(90)
  .default(14)
  .describe("Days in which everything has to happen")

export const ProjectId = z.string().describe("The id of a project, as listed by projects")

export const Scope = z.object({
  project: ProjectId,
  period: z
    .enum(periods)
    .default("28d")
    .describe("Whole weeks up to now, in the project's time zone"),
  filters: Filters.default({}).describe(
    "Keeps the sessions where every property has exactly this value. An empty source is a direct visit.",
  ),
})
export type Scope = z.infer<typeof Scope>

export const About = z.object({
  from: z.iso.date(),
  to: z.iso.date().describe("Today, which is still in progress"),
  timeZone: z.string(),
  link: z.string().describe("The same numbers on the web"),
})
