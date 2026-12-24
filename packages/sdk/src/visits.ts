import { add } from "./send.ts"

const LONGEST_REST = 30 * 60_000
const CLICKABLE = "a, button, [role=button], input[type=submit], input[type=button]"

const hostOf = (url: string) =>
  URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : ""
const withoutQuery = (url: string) => url.replace(/[?#].*$/, "")

export function cameFrom() {
  const search = new URLSearchParams(location.search)
  const referrer = hostOf(document.referrer)
  return {
    source: search.get("utm_source") ?? (referrer === hostOf(location.href) ? "" : referrer),
    campaign: search.get("utm_campaign") ?? "",
  }
}

function describePage() {
  const search = new URLSearchParams(location.search)
  const tags = ["utm_medium", "utm_content", "utm_term"].flatMap((name) => {
    const value = search.get(name)
    return value ? [[name, value]] : []
  })
  return {
    title: document.title,
    referrer: withoutQuery(document.referrer),
    language: navigator.language,
    screen: `${screen.width}x${screen.height}`,
    ...Object.fromEntries(tags),
  }
}

function scrolled() {
  const { scrollHeight } = document.documentElement
  return Math.min(100, Math.round(((scrollY + innerHeight) / Math.max(scrollHeight, 1)) * 100))
}

export function watchVisits() {
  let path = location.pathname
  let depth = 0
  let shownAt: number | undefined
  let touchedAt = 0

  const show = () => {
    if (document.visibilityState === "hidden") return
    shownAt = touchedAt = Date.now()
    depth = Math.max(depth, scrolled())
  }

  const leave = () => {
    if (shownAt === undefined) return
    const at = Math.min(Date.now(), touchedAt + LONGEST_REST)
    const seconds = Math.min(86_400, Math.max(0, at - shownAt) / 1000)
    add("page_leave", { scrolled: depth }, { path, at, seconds })
    shownAt = undefined
  }

  const open = () => {
    path = location.pathname
    depth = 0
    add("page_view", describePage())
    show()
  }

  const touch = () => {
    if (Date.now() - touchedAt > LONGEST_REST) {
      leave()
      show()
    }
    touchedAt = Date.now()
    depth = Math.max(depth, scrolled())
  }

  const move = () => {
    if (location.pathname === path) return
    leave()
    open()
  }

  for (const name of ["pushState", "replaceState"] as const) {
    const original = history[name]
    history[name] = function (...args) {
      original.apply(this, args)
      queueMicrotask(move)
    }
  }
  addEventListener("popstate", move)
  for (const name of ["scroll", "pointermove", "pointerdown", "keydown"])
    addEventListener(name, touch, { passive: true, capture: true })
  document.addEventListener("visibilitychange", () =>
    document.visibilityState === "hidden" ? leave() : show(),
  )

  open()
}

export function watchClicks() {
  document.addEventListener(
    "click",
    ({ target }) => {
      const clicked = target instanceof Element ? target.closest(CLICKABLE) : null
      if (!clicked || clicked.closest("[data-oa-ignore]")) return
      const words =
        clicked.getAttribute("aria-label") ||
        (clicked instanceof HTMLInputElement ? clicked.value : clicked.textContent) ||
        ""
      add("click", {
        text: words.trim().replace(/\s+/g, " ").slice(0, 100),
        ...(clicked instanceof HTMLAnchorElement && { link: withoutQuery(clicked.href) }),
      })
    },
    { capture: true },
  )
}
