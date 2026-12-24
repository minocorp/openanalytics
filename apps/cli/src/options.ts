import { parseArgs } from "node:util"
import { z } from "zod"

type Field = {
  type?: string
  enum?: string[]
  default?: unknown
  description?: string
  properties?: Record<string, unknown>
  additionalProperties?: unknown
  nullable?: boolean
  anyOf?: Field[]
}
type Shape = { properties?: Record<string, Field>; required?: string[] }

function plain({ anyOf, ...field }: Field): Field {
  const chosen = anyOf?.find(({ type }) => type !== "null")
  return chosen ? { ...field, ...chosen, nullable: anyOf!.length > 1 } : field
}

function shapeOf(schema: z.ZodType | undefined) {
  const { properties = {}, required = [] } = (
    schema ? z.toJSONSchema(schema, { io: "input" }) : {}
  ) as Shape
  const fields = Object.entries(properties).map(([name, field]) => [name, plain(field)] as const)
  return { fields: new Map(fields), required }
}

function hint({ type, enum: choices, properties, nullable }: Field) {
  if (choices) return [...choices, ...(nullable ? ["null"] : [])].join("|")
  if (properties) return `name=value or JSON (${Object.keys(properties).join(", ")})`
  if (type === "object") return "name=value or JSON"
  if (nullable) return `${type} or null`
  return type === "boolean" ? "" : type === "array" ? "value, may be repeated" : (type ?? "")
}

export function describeOptions(schema: z.ZodType | undefined) {
  const { fields, required } = shapeOf(schema)
  return [...fields].map(([name, field]) => {
    const usage = `  --${name} ${hint(field)}`.trimEnd()
    const kind = required.includes(name)
      ? "Required"
      : ["string", "number", "boolean"].includes(typeof field.default)
        ? `${JSON.stringify(field.default)} unless given`
        : "Optional"
    return `${usage}\n      ${[field.description?.replace(/\.$/, ""), kind].filter(Boolean).join(". ")}`
  })
}

function pair(text: string) {
  const at = text.indexOf("=")
  if (at < 1) throw new Error(`"${text}" should look like name=value`)
  return [text.slice(0, at), text.slice(at + 1)]
}

function readObject(given: string[]) {
  const [first] = given
  if (!first.startsWith("{")) return Object.fromEntries(given.map(pair))
  try {
    return JSON.parse(first) as unknown
  } catch {
    throw new Error(`"${first}" is not JSON`)
  }
}

function read({ type, nullable }: Field, given: unknown) {
  if (nullable && given === "null") return null
  if (type === "object") return readObject(given as string[])
  return type === "number" || type === "integer" ? Number(given) : given
}

export function readInput(schema: z.ZodType | undefined, args: string[]) {
  const { fields } = shapeOf(schema)
  const { values } = parseArgs({
    args,
    options: Object.fromEntries(
      [...fields].map(([name, { type }]) => [
        name,
        {
          type: type === "boolean" ? ("boolean" as const) : ("string" as const),
          multiple: type === "object" || type === "array",
        },
      ]),
    ),
  })
  const input = Object.fromEntries(
    Object.entries(values).map(([name, given]) => [name, read(fields.get(name)!, given)]),
  )
  const checked = schema?.safeParse(input)
  if (checked?.error) throw new Error(z.prettifyError(checked.error))
  return input
}
