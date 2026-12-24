import { parseSync } from "oxc-parser"

type Node = Record<string, unknown> & { type: string; start: number; end: number }

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "start" in value && "type" in value

function nameOf(value: unknown) {
  if (!isNode(value)) return ""
  if (value.type === "Identifier") return String(value.name)
  if (value.type === "PrivateIdentifier") return `#${String(value.name)}`
  return value.type === "Literal" ? String(value.value) : ""
}

function assigned({ left }: Node) {
  return isNode(left) ? nameOf(left.property) || nameOf(left) : ""
}

export function enclosingFunction(source: string, file: string, line: number, column: number) {
  let offset = column
  for (let from = 0, i = 1; i < line; i++) {
    from = source.indexOf("\n", from) + 1
    offset = from + column
  }

  let found = ""
  const visit = (value: unknown, given: string, owner: string) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, "", owner)
      return
    }
    if (!isNode(value) || offset < value.start || offset >= value.end) return
    const { type } = value
    const name = nameOf(value.id) || nameOf(value.key) || given
    const isClass = type.startsWith("Class") && type !== "ClassBody"
    if (type.includes("Function") && name) found = name
    const passed = type === "AssignmentExpression" ? assigned(value) : name
    const member = type === "MethodDefinition" || type === "PropertyDefinition"
    for (const [key, child] of Object.entries(value)) {
      const names = key === "value" || key === "init" || key === "right"
      visit(
        child,
        names ? (member && owner ? `${owner}.${passed}` : passed) : "",
        isClass ? name : owner,
      )
    }
  }
  visit(parseSync(file, source).program, "", "")
  return found
}
