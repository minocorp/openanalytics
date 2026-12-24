import { onCLS, onINP, onLCP } from "web-vitals"

import { report, watchErrors } from "./errors.ts"
import { watchRequests } from "./requests.ts"
import { add, connect, forgetUser, type Options, type Properties, setUser } from "./send.ts"
import { cameFrom, watchClicks, watchVisits } from "./visits.ts"

export type { Options, Properties }

const safely =
  <Args extends unknown[]>(run: (...args: Args) => void) =>
  (...args: Args) => {
    if (typeof window === "undefined") return
    try {
      run(...args)
    } catch (error) {
      console.warn("OpenAnalytics", error)
    }
  }

let started = false

function watch() {
  watchErrors()
  watchRequests()
  watchVisits()
  watchClicks()
  for (const on of [onLCP, onINP, onCLS])
    on(({ name, value }) => add("web_speed", { metric: name, value }))
}

export const start = safely((options: Options) => {
  if (started) return
  started = true
  connect(options, cameFrom())
  const { prerendering } = document as Document & { prerendering?: boolean }
  if (prerendering) document.addEventListener("prerenderingchange", watch, { once: true })
  else watch()
})

export const track = safely((name: string, properties?: Properties) => add(name, properties))

export const identify = safely((id: string | number, properties?: Properties) =>
  setUser({ id: String(id), properties }),
)

export const error = safely((thrown: unknown, context?: Properties) =>
  report(thrown, true, context),
)

export const reset = safely(() => forgetUser())
