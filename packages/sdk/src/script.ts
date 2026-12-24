import { error, identify, reset, start, track } from "./index.ts"

const script = document.currentScript as HTMLScriptElement
const { key, host, version, remember, development } = script.dataset

if (key)
  start({
    key,
    host: host ?? new URL(script.src).origin,
    version,
    remember: remember !== undefined,
    development: development !== undefined,
  })
else console.warn("OpenAnalytics needs data-key on its script")

Object.assign(window, { openanalytics: { track, identify, error, reset } })
