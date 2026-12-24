import { cn } from "cn"
import type { ReactNode } from "react"

export function Facts({
  items,
  className,
}: {
  items: [name: string, value: ReactNode][]
  className?: string
}) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,auto)_1fr]", className)}>
      {items.map(([name, value], i) => (
        <div key={i} className="sm:contents">
          <dt className="wrap-anywhere text-ink-soft">{name}</dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
