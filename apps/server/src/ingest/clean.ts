export type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

const MAX_PROPERTIES = 50
const MAX_LENGTH = 32_000
const MAX_TEXT = 8_000

const IDENTIFIER =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?=\D*\d)[0-9a-z]{20,}|\d{5,})$/i

export function tidyPath(path: string) {
  const [place, query] = path.split(/(?=\?)/, 2)
  let readable = place
  try {
    readable = decodeURI(place)
  } catch {}
  const tidy = readable
    .split("/")
    .map((part) => (IDENTIFIER.test(part) ? ":id" : part))
    .join("/")
  return tidy + (query ?? "")
}

const cleanText = (text: string) => text.replaceAll("\0", "").toWellFormed()

export function clean(value: Json): Json {
  if (typeof value === "string") return cleanText(value)
  if (Array.isArray(value)) return value.map(clean)
  if (value === null || typeof value !== "object") return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [cleanText(key), clean(item)]),
  )
}

export function fit(properties: Record<string, Json>) {
  const entries = Object.entries(properties)
  const kept: Record<string, Json> = {}
  let length = 0
  let truncated = entries.length > MAX_PROPERTIES
  for (const [key, value] of entries.slice(0, MAX_PROPERTIES)) {
    const short = typeof value === "string" ? value.slice(0, MAX_TEXT) : value
    const size = key.length + JSON.stringify(short).length
    truncated ||= short !== value || length + size > MAX_LENGTH
    if (length + size > MAX_LENGTH) continue
    length += size
    kept[key] = short
  }
  return truncated ? { ...kept, truncated } : kept
}
