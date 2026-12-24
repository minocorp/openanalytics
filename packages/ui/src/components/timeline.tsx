import { cn } from "cn"
import type { ReactNode } from "react"

import { Facts } from "@openanalytics/ui/components/facts"

export type TimelineItem = {
  time: string
  kind: "page" | "event" | "error"
  name: ReactNode
  detail?: string
  properties?: [name: string, value: string][]
}

const dot = { page: "bg-series-other", event: "bg-pen", error: "bg-bad" }

export function Timeline({ items, className }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol className={cn("grid grid-cols-[auto_7px_1fr] gap-x-2.5", className)}>
      {items.map((item, i) => (
        <li key={i} className="col-span-full grid grid-cols-subgrid items-baseline py-0.5">
          <time className="text-ink-soft">{item.time}</time>
          <span className={cn("relative -top-px size-2 rounded-full", dot[item.kind])} />
          {item.properties?.length ? (
            <details className="min-w-0">
              <summary className="rounded-sm focus-pen">
                <What {...item} />
              </summary>
              <Facts items={item.properties} className="my-1.5 border-l pl-3" />
            </details>
          ) : (
            <div className="min-w-0 pl-4">
              <What {...item} />
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

function What({ kind, name, detail }: TimelineItem) {
  return (
    <span className="wrap-anywhere">
      {kind === "event" ? (
        <code className="font-mono">{name}</code>
      ) : (
        <span className={kind === "error" ? "font-semibold" : "text-ink-soft"}>{name}</span>
      )}
      {detail && <span className="text-ink-soft"> {detail}</span>}
    </span>
  )
}
