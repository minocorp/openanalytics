import { cn } from "cn"
import { ChevronRightIcon } from "lucide-react"
import {
  Area,
  CartesianGrid,
  ComposedChart as Chart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Cell, Heading, Row, Table } from "@openanalytics/ui/components/table"
import { type Format, useLocale } from "@openanalytics/ui/hooks/use-locale"
import { float } from "@openanalytics/ui/lib/styles"

export type Series = {
  name: string
  values: (number | null)[]
  total: number | null
  muted?: boolean
}

type Lines = { series: Series[]; format?: Format }

const HEIGHT = 240
const BELOW = 96
const TOP = 20
const DATES = 30
const GAP = 48

function ticksFor(series: Series[], as: Format, most: number) {
  const values = series.flatMap((s) => s.values.filter((v) => v !== null))
  if (as === "percent") {
    const lowest = Math.min(1, ...values)
    const hangs = lowest >= 0.5
    const range = Math.max(0.1, hangs ? 1 - lowest : Math.max(...values))
    const step = [0.05, 0.1, 0.2, 0.25, 0.5].find((n) => n * most >= range - 1e-9) ?? 0.5
    const ticks = Array.from({ length: Math.ceil(range / step - 1e-9) + 1 }, (_, i) => i * step)
    return hangs ? ticks.map((n) => 1 - n).reverse() : ticks
  }
  const highest = Math.max(1, ...values)
  const round =
    as === "duration"
      ? [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10_800, 21_600, 43_200]
      : [1, 2, 3, 5].map((n) => n * 10 ** Math.floor(Math.log10(highest / most)))
  const step =
    round.find((n) => n >= 1 && n * most >= highest) ?? 10 ** Math.ceil(Math.log10(highest / most))
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, i) => i * step)
}

const isAlone = (values: (number | null)[], i: number) =>
  values[i] !== null && (values[i - 1] ?? null) === null && (values[i + 1] ?? null) === null

export function LineChart({
  labels,
  series,
  format: as = "count",
  below,
  markers = [],
  className,
}: Lines & {
  labels: string[]
  below?: Lines
  markers?: { label: string; text: string }[]
  className?: string
}) {
  const { t, format } = useLocale()
  const height = below ? HEIGHT + GAP + BELOW : HEIGHT
  const room = height - TOP - DATES
  const parts = [
    { series, as, from: below ? (BELOW + GAP) / room : 0, to: 1, most: 3 },
    ...(below
      ? [{ series: below.series, as: below.format ?? "count", from: 0, to: BELOW / room, most: 2 }]
      : []),
  ].map(({ series, as, from, to, most }) => {
    const ticks = ticksFor(series, as, most)
    const [low, high] = [ticks[0], ticks.at(-1)!]
    const y = (value: number) => from + ((value - low) / (high - low)) * (to - from)
    let next = 1
    return {
      as,
      from,
      ticks: ticks.map((value) => ({ y: y(value), text: format(value, as), zero: value === 0 })),
      lines: series.map((s) => ({
        ...s,
        as,
        color: s.muted ? "var(--color-series-other)" : `var(--color-series-${next++})`,
        y: (i: number) => {
          const value = s.values[i]
          return value === null ? null : y(value)
        },
      })),
    }
  })
  const lines = parts.flatMap((part) => part.lines)
  const ticks = parts.flatMap((part) => part.ticks)
  const swatch = (color: string) => (
    <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
  )
  const legend = (part: (typeof parts)[number]) => (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {part.lines.map(({ name, total, color }) => (
        <li key={name} className="flex items-center gap-1.5 text-ink-soft">
          {swatch(color)}
          {name}
          <b className="font-semibold text-ink">{format(total, part.as)}</b>
        </li>
      ))}
    </ul>
  )
  return (
    <div className={className}>
      <div className="px-4 pt-4">{legend(parts[0])}</div>
      <div
        className="relative mx-4 my-2 text-xs [&_svg]:overflow-visible [&_text]:fill-ink-soft"
        style={{ height }}
      >
        <ResponsiveContainer initialDimension={{ width: 640, height }}>
          <Chart
            data={labels.map((label, i) => ({ label, ys: lines.map((line) => line.y(i)) }))}
            margin={{ top: TOP, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke="var(--color-rule)" />
            <XAxis
              dataKey="label"
              height={DATES}
              tickMargin={8}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
              interval="equidistantPreserveStart"
            />
            <YAxis
              width="auto"
              tickLine={false}
              axisLine={false}
              domain={[0, 1]}
              ticks={ticks.map((tick) => tick.y)}
              interval={0}
              tickFormatter={(_, i: number) => ticks[i]?.text ?? ""}
            />
            {markers.map(({ label, text }) => (
              <ReferenceLine
                key={label}
                x={label}
                stroke="var(--color-ink-soft)"
                strokeDasharray="2 3"
                label={{ value: text, position: "top", fill: "var(--color-ink-soft)" }}
              />
            ))}
            <Tooltip
              isAnimationActive={false}
              content={({ active, label }) => {
                const i = labels.indexOf(String(label))
                if (!active || i < 0) return null
                return (
                  <div className={cn(float, "grid gap-1 px-3 py-2")}>
                    <div className="font-medium">{label}</div>
                    {lines.map(({ name, values, color, as }, n) => (
                      <div key={n} className="flex items-center gap-1.5 text-ink-soft">
                        {swatch(color)}
                        {name}
                        <b className="ml-auto pl-3 font-semibold text-ink">
                          {format(values[i], as)}
                        </b>
                      </div>
                    ))}
                  </div>
                )
              }}
            />
            {parts.map(({ lines: [first, ...rest], ticks, from }, i) =>
              ticks[0].zero && rest.every((line) => line.muted) ? (
                <Area
                  key={`area-${i}`}
                  dataKey={(row: { ys: (number | null)[] }) => row.ys[lines.indexOf(first)]}
                  baseValue={from}
                  stroke="none"
                  fill={first.color}
                  fillOpacity={0.1}
                  activeDot={false}
                  isAnimationActive={false}
                />
              ) : null,
            )}
            {lines.map(({ name, values, color, muted }, n) => (
              <Line
                key={n}
                name={name}
                dataKey={(row: { ys: (number | null)[] }) => row.ys[n]}
                stroke={color}
                strokeWidth={muted ? 1.5 : 2}
                dot={({ key, cx, cy, index }) =>
                  isAlone(values, index) ? (
                    <circle key={key} cx={cx} cy={cy} r={muted ? 1.5 : 2.5} fill={color} />
                  ) : (
                    <g key={key} />
                  )
                }
                isAnimationActive={false}
              />
            ))}
          </Chart>
        </ResponsiveContainer>
        {below && (
          <div
            className="pointer-events-none absolute left-0 bg-paper pr-2 text-sm"
            style={{ bottom: DATES + BELOW + 12 }}
          >
            {legend(parts[1])}
          </div>
        )}
      </div>
      <details className="group border-t">
        <summary className="flex list-none items-center gap-1.5 px-4 py-2.5 font-medium text-ink-soft focus-pen -outline-offset-2 hover:text-ink">
          <ChevronRightIcon className="size-4 group-open:rotate-90" />
          {t.asTable}
        </summary>
        <div
          tabIndex={0}
          role="region"
          aria-label={t.asTable}
          className="max-h-70 overflow-y-auto focus-pen -outline-offset-2"
        >
          <Table>
            <thead>
              <Row>
                <Heading>{t.date}</Heading>
                {lines.map(({ name }, n) => (
                  <Heading key={n} number>
                    {name}
                  </Heading>
                ))}
              </Row>
            </thead>
            <tbody>
              {labels.map((label, i) => (
                <Row key={label}>
                  <Cell>{label}</Cell>
                  {lines.map(({ values, as }, n) => (
                    <Cell key={n} number>
                      {format(values[i], as)}
                    </Cell>
                  ))}
                </Row>
              ))}
            </tbody>
          </Table>
        </div>
      </details>
    </div>
  )
}
