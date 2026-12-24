import { cn } from "cn"
import { useState } from "react"

import { Button } from "@openanalytics/ui/components/button"
import { type Format, useLocale } from "@openanalytics/ui/hooks/use-locale"

const count = "w-20 shrink-0 text-right"
const rateColumn = "w-20 shrink-0 text-right @md:w-28"

const TAIL = 12

function Label({ text }: { text: string }) {
  if (text.length < 3 * TAIL) return <span className="truncate">{text}</span>
  return (
    <span className="flex min-w-0" title={text}>
      <span className="truncate">{text.slice(0, -TAIL)}</span>
      <span className="shrink-0 whitespace-pre">{text.slice(-TAIL)}</span>
    </span>
  )
}

export function BarList({
  items,
  total,
  columns,
  rateFormat = "percent",
  onSelect,
  limit = 7,
  groups = items.length,
  className,
}: {
  items: {
    id?: string
    label: string
    value: number
    rate: number | null
    smallSample?: boolean
    worse?: boolean
    fixed?: boolean
  }[]
  total: number
  columns: [string, string]
  rateFormat?: Format
  onSelect: (id: string) => void
  limit?: number
  groups?: number
  className?: string
}) {
  const { t, format } = useLocale()
  const [all, setAll] = useState(false)
  const isCut = groups > items.length
  return (
    <div className={cn("@container flex flex-col gap-1 p-2", className)}>
      <div aria-hidden className="flex items-end gap-3 px-2 pt-1 pb-0.5 text-xs text-ink-soft">
        <span className="flex-1" />
        <span className={count}>{columns[0]}</span>
        <span className={rateColumn}>{columns[1]}</span>
      </div>
      {items
        .slice(0, all ? undefined : limit)
        .map(({ label, value, rate, smallSample, worse, fixed, id = label }) => (
          <button
            key={id}
            type="button"
            disabled={fixed}
            onClick={() => onSelect(id)}
            className="flex min-h-control items-center gap-3 rounded-md pr-2 text-left focus-pen not-disabled:hover:bg-wash"
          >
            <span className="relative isolate flex min-w-0 flex-1 items-center self-stretch px-2">
              <span
                className="absolute inset-y-0 left-0 -z-10 rounded-md bg-pen-wash"
                style={{ width: `${total && (value / total) * 100}%` }}
              />
              <Label text={label} />
            </span>
            <span className={cn(count, "font-medium")}>
              <span className="sr-only">{columns[0]} </span>
              {format(value)}
            </span>
            <span className={cn(rateColumn, worse ? "font-medium text-bad" : "text-ink-soft")}>
              <span className="sr-only">{columns[1]} </span>
              {smallSample ? (
                <span className="text-xs">{t.smallSample}</span>
              ) : (
                <>
                  {worse && <span aria-hidden>↓ </span>}
                  {format(rate, rateFormat)}
                  {worse && <span className="sr-only"> {t.worse}</span>}
                </>
              )}
            </span>
          </button>
        ))}
      {!all && items.length > limit && (
        <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
          {isCut
            ? t.showTop(format(items.length), format(groups))
            : t.showAll(format(items.length))}
        </Button>
      )}
      {isCut && (all || items.length <= limit) && (
        <p className="px-2 py-1 text-xs text-ink-soft">
          {t.top(format(items.length), format(groups))}
        </p>
      )}
    </div>
  )
}
