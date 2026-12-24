import { cn } from "cn"

import { useLocale } from "@openanalytics/ui/hooks/use-locale"

const colors = ["bg-series-1", "bg-series-2", "bg-series-3", "bg-series-4", "bg-series-5"]

export type FunnelSelection = {
  step: number
  series: number
  who: "stayed" | "dropped"
}

export function Funnel({
  steps,
  series,
  onSelect,
  className,
}: {
  steps: string[]
  series: { name: string; counts: number[]; seconds?: (number | null)[]; rest?: boolean }[]
  onSelect: (selection: FunnelSelection) => void
  className?: string
}) {
  const { t, format } = useLocale()
  const split = series.length > 1
  const people = (n: number, selection: FunnelSelection, label: string) =>
    series[selection.series].rest ? (
      t.peopleCount(format(n))
    ) : (
      <button
        type="button"
        aria-label={label}
        className="justify-self-end rounded-sm underline-offset-4 focus-pen hover:underline"
        onClick={() => onSelect(selection)}
      >
        {t.peopleCount(format(n))}
      </button>
    )
  return (
    <ol className={cn("divide-y px-4", className)}>
      {steps.map((name, step) => (
        <li key={step} className="py-3">
          <div className="mb-1 flex items-baseline gap-2">
            <div className="min-w-0 truncate font-semibold" title={name}>
              {step + 1}. <code className="font-mono font-normal">{name}</code>
            </div>
            {!split && series[0].seconds?.[step] != null && (
              <span className="shrink-0 text-ink-soft">
                {t.median(format(series[0].seconds[step], "duration"))}
              </span>
            )}
          </div>
          {series.map(({ name: group, counts, rest }, i) => {
            const count = counts[step]
            const before = step ? counts[step - 1] : null
            const who = split ? `${group} ${name}` : name
            return (
              <div
                key={group}
                className={cn(
                  "grid min-h-6.5 items-center gap-3 text-right whitespace-nowrap",
                  split
                    ? "grid-cols-[64px_1fr_84px_40px] md:grid-cols-[110px_1fr_100px_50px_160px]"
                    : "grid-cols-[1fr_84px_40px] md:grid-cols-[1fr_100px_50px_160px]",
                )}
              >
                {split && <span className="truncate text-left">{group}</span>}
                <div className="rounded-sm bg-wash">
                  <div
                    className={cn(
                      "h-5 rounded-sm",
                      count > 0 && "min-w-0.5",
                      rest ? "bg-series-other" : colors[i],
                    )}
                    style={{ width: `${counts[0] ? (count / counts[0]) * 100 : 0}%` }}
                  />
                </div>
                {people(
                  count,
                  { step, series: i, who: "stayed" },
                  `${who} ${t.peopleCount(format(count))}`,
                )}
                <span className="font-semibold">
                  {before ? format(Math.round((count / before) * 100) / 100, "percent") : ""}
                </span>
                <span className="text-ink-soft max-md:hidden">
                  {before !== null && (
                    <>
                      {t.dropped}{" "}
                      {people(
                        before - count,
                        { step, series: i, who: "dropped" },
                        `${who} ${t.dropped} ${t.peopleCount(format(before - count))}`,
                      )}
                    </>
                  )}
                </span>
              </div>
            )
          })}
        </li>
      ))}
    </ol>
  )
}
