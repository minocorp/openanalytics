import { cn } from "cn"

import { Badge } from "@openanalytics/ui/components/badge"
import { type Format, useLocale } from "@openanalytics/ui/hooks/use-locale"

export type Metric = {
  id: string
  label: string
  value: number | null
  before: number | null
  format?: Format
  lowerIsBetter?: boolean
}

export function Metrics({
  items,
  selected,
  onSelect,
  smallSample = false,
  className,
}: {
  items: Metric[]
  selected: string
  onSelect: (id: string) => void
  smallSample?: boolean
  className?: string
}) {
  const { t, format, change } = useLocale()
  const compares = items.some(({ before }) => before !== null)
  return (
    <div className={cn("@container", className)}>
      <div
        className={cn(
          "grid grid-cols-2 overflow-hidden border-b",
          items.length % 3 === 0 && "@min-[450px]:grid-cols-3",
          items.length > 4
            ? "@min-[900px]:auto-cols-fr @min-[900px]:grid-flow-col @min-[900px]:grid-cols-none"
            : "@min-[600px]:auto-cols-fr @min-[600px]:grid-flow-col @min-[600px]:grid-cols-none",
        )}
      >
        {items.map((item) => {
          const { value, before, lowerIsBetter } = item
          const diff = smallSample ? null : change(value, before, item.format ?? "count")
          const delta = (value ?? 0) - (before ?? 0)
          const good = lowerIsBetter ? delta < 0 : delta > 0
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === selected}
              onClick={() => onSelect(item.id)}
              className="relative flex flex-col gap-0.5 px-4 pt-3.5 pb-4 text-left shadow-[1px_0_0_var(--color-rule),0_1px_0_var(--color-rule)] focus-pen -outline-offset-2 hover:bg-wash aria-pressed:after:absolute aria-pressed:after:inset-x-0 aria-pressed:after:bottom-0 aria-pressed:after:h-0.5 aria-pressed:after:bg-pen"
            >
              <span className="text-ink-soft">{item.label}</span>
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-2xl font-semibold tracking-tight">
                  {format(value, item.format)}
                </span>
                {diff ? (
                  <Badge tone={delta === 0 ? "neutral" : good ? "good" : "bad"}>{diff}</Badge>
                ) : compares ? (
                  <span className="text-xs text-ink-soft">
                    {smallSample && before !== null
                      ? t.earlier(format(before, item.format))
                      : t.noComparison}
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
