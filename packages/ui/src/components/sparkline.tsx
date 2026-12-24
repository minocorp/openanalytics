import { cn } from "cn"

const HEIGHT = 20

export function Sparkline({
  label,
  values,
  className,
}: {
  label: string
  values: number[]
  className?: string
}) {
  const highest = Math.max(1, ...values)
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${values.length} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={cn("h-5 w-28", className)}
    >
      {values.map((value, i) => {
        const height = value ? Math.max(2, (value / highest) * HEIGHT) : 1
        return (
          <rect
            key={i}
            x={i + 0.1}
            y={HEIGHT - height}
            width={0.8}
            height={height}
            className={value ? "fill-series-1" : "fill-rule"}
          />
        )
      })}
    </svg>
  )
}
