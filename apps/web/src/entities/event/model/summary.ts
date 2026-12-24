import type { Occurrence } from "@/shared/api"

const MOST = 3

const write = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value))

export const toPairs = (properties: Record<string, unknown>) =>
  Object.entries(properties).map(([name, value]): [string, string] => [name, write(value)])

export function summary({ name, properties }: Pick<Occurrence, "name" | "properties">) {
  if (name === "click") return write(properties.text ?? "")
  if (name === "error") return write(properties.message ?? "")
  if (name === "web_speed")
    return `${write(properties.metric)} ${Math.round(Number(properties.value) * 100) / 100}`
  return Object.values(properties).slice(0, MOST).map(write).join(", ")
}
