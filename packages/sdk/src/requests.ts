import { add, isOwn } from "./send.ts"

const MOST_FAILURES = 30

let count = 0

function failed(method: string, address: string | URL, status: number) {
  const url = new URL(address, location.href)
  if (isOwn(url.href) || ++count > MOST_FAILURES) return
  const place = url.origin === location.origin ? url.pathname : url.origin + url.pathname
  add("request_failed", { method: method.toUpperCase(), url: place, status })
}

const isAbort = (thrown: unknown) => thrown instanceof Error && thrown.name === "AbortError"

function watchFetch() {
  const original = window.fetch
  window.fetch = function (input, init) {
    const about = input instanceof Request ? input : { url: input, method: "GET" }
    const method = init?.method ?? about.method
    return original.call(this, input, init).then(
      (response) => {
        if (response.status >= 400) failed(method, about.url, response.status)
        return response
      },
      (thrown: unknown) => {
        if (!isAbort(thrown)) failed(method, about.url, 0)
        throw thrown
      },
    )
  }
}

function watchXhr() {
  const { prototype } = XMLHttpRequest
  const open: XMLHttpRequest["open"] = Reflect.get(prototype, "open")
  function watched(this: XMLHttpRequest, ...args: Parameters<typeof open>) {
    const [method, url] = args
    const end = ({ type }: Event) => {
      if (type !== "load" || this.status >= 400) failed(method, url, this.status)
    }
    for (const name of ["load", "error", "timeout"])
      this.addEventListener(name, end, { once: true })
    open.apply(this, args)
  }
  prototype.open = watched as typeof open
}

export function watchRequests() {
  watchFetch()
  watchXhr()
}
