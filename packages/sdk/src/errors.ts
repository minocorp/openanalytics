import { add, type Properties } from "./send.ts"

const MOST_ERRORS = 30
const EXTENSION = /\b(chrome|moz|safari-web|safari)-extension:\/\//
const UNHELPFUL = /^Script error\.?$|^ResizeObserver loop/

let count = 0

function describe(thrown: unknown) {
  if (thrown instanceof Error)
    return { type: thrown.name, message: thrown.message, stack: thrown.stack ?? "" }
  const message = typeof thrown === "string" ? thrown : (JSON.stringify(thrown) ?? "undefined")
  return { type: "Error", message, stack: "" }
}

export function report(thrown: unknown, handled: boolean, context: Properties = {}) {
  const error = describe(thrown)
  if (UNHELPFUL.test(error.message) || EXTENSION.test(error.stack)) return
  if (++count > MOST_ERRORS) return
  add("error", { ...context, ...error, handled })
}

export function watchErrors() {
  addEventListener("error", ({ error, message }) => report(error ?? message, false))
  addEventListener("unhandledrejection", ({ reason }) => report(reason, false))
}
