import { z } from "zod"

export const automatic = [
  "page_view",
  "page_leave",
  "click",
  "web_speed",
  "request_failed",
  "error",
] as const

const text = (length: number) => z.string().transform((value) => value.slice(0, length))
const Properties = z.record(z.string(), z.json())

export const Event = z.object({
  name: text(64).pipe(z.string().min(1)),
  ago: z.number().min(0),
  path: text(1000),
  seconds: z.number().min(0).max(86_400).default(0),
  properties: Properties.default({}),
})
export type Event = z.input<typeof Event>

export const Batch = z.object({
  key: z.string(),
  id: z.uuid(),
  visit: z.uuid(),
  user: z
    .object({ id: text(200).pipe(z.string().min(1)), properties: Properties.optional() })
    .optional(),
  device: z.uuid().optional(),
  source: text(200).default(""),
  campaign: text(200).default(""),
  version: text(100).default(""),
  development: z.boolean().default(false),
  automated: z.boolean().default(false),
  events: z.array(Event).max(200),
})
export type Batch = z.input<typeof Batch>
