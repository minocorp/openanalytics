import type { Batch, Event } from "@openanalytics/contract/ingest"

export type Properties = NonNullable<Event["properties"]>
type User = NonNullable<Batch["user"]>
type Origin = Pick<Batch, "source" | "campaign">
type Waiting = Omit<Event, "ago"> & { at: number }

export type Options = {
  key: string
  host: string
  version?: string
  remember?: boolean
  development?: boolean
}

const PAUSE = 3_000
const MOST_WAITING = 50
const MOST_TRIES = 6
const KEEPALIVE_LIMIT = 60_000
const DEVICE = "openanalytics-device"

function uuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-")
}

function rememberedDevice() {
  const known = localStorage.getItem(DEVICE)
  if (known) return known
  const device = uuid()
  localStorage.setItem(DEVICE, device)
  return device
}

let options: Options | undefined
let origin: Origin = {}
let device: string | undefined
let visit = uuid()
let user: User | undefined
let waiting: Waiting[] = []
let timer: ReturnType<typeof setTimeout> | undefined

export function connect(chosen: Options, from: Origin) {
  options = { ...chosen, host: chosen.host.replace(/\/+$/, "") }
  origin = from
  if (chosen.remember) device = rememberedDevice()
  schedule()
}

export const isOwn = (url: string) => options !== undefined && url === `${options.host}/e`

export function add(name: string, properties: Properties = {}, more: Partial<Waiting> = {}) {
  if (typeof window === "undefined") return
  waiting.push({ name, path: location.pathname, at: Date.now(), properties, ...more })
  schedule()
}

export function setUser(next: User) {
  if (user && user.id !== next.id) forgetUser()
  user = next
  schedule(true)
}

export function forgetUser() {
  flush()
  user = undefined
  visit = uuid()
  if (!device) return
  localStorage.removeItem(DEVICE)
  device = rememberedDevice()
}

function schedule(always = false) {
  if (!options || !(waiting.length || always)) return
  if (document.visibilityState === "hidden" || waiting.length >= MOST_WAITING) queueMicrotask(flush)
  else timer ??= setTimeout(flush, PAUSE, always)
}

export function flush(evenEmpty = false) {
  if (!options || !(waiting.length || evenEmpty)) return
  clearTimeout(timer)
  timer = undefined
  const { key, host, version, development } = options
  const events = waiting.splice(0, 200)
  const batch = {
    key,
    id: uuid(),
    visit,
    device,
    user,
    version,
    development,
    automated: navigator.webdriver,
    ...origin,
  }
  if (user) user = { id: user.id }
  void post(`${host}/e`, batch, events)
  schedule()
}

async function post(url: string, batch: Omit<Batch, "events">, events: Waiting[], tried = 1) {
  const body = JSON.stringify({
    ...batch,
    events: events.map(({ at, ...event }) => ({ ...event, ago: Math.max(0, Date.now() - at) })),
  } satisfies Batch)
  const status = await fetch(url, {
    method: "POST",
    body,
    credentials: "omit",
    keepalive: body.length < KEEPALIVE_LIMIT,
  }).then(
    (response) => response.status,
    () => 503,
  )
  if ((status !== 429 && status < 500) || tried === MOST_TRIES) return
  setTimeout(() => void post(url, batch, events, tried + 1), PAUSE * 2 ** tried)
}
