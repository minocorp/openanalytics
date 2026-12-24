import { cn } from "cn"

import { Cell, Heading, Table } from "@openanalytics/ui/components/table"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

const heat = ["bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4", "bg-heat-5"]

export type Cohort = {
  label: string
  size: number
  returned: (number | null)[]
}

export function RetentionGrid({
  unit,
  cohorts,
  className,
}: {
  unit: "day" | "week"
  cohorts: Cohort[]
  className?: string
}) {
  const { t, format } = useLocale()
  const width = Math.max(0, ...cohorts.map(({ returned }) => returned.length))
  const later = Array.from({ length: width }, (_, i) => i)
  const laterText = unit === "day" ? t.daysLater : t.weeksLater
  return (
    <Table className={cn("border-separate border-spacing-0.5", className)}>
      <thead>
        <tr>
          <Heading>{unit === "day" ? t.firstDay : t.firstWeek}</Heading>
          <Heading number>{t.people}</Heading>
          {later.map((i) => (
            <Heading key={i} className="px-2 text-center">
              {laterText(format(i + 1))}
            </Heading>
          ))}
        </tr>
      </thead>
      <tbody>
        {cohorts.map(({ label, size, returned }) => (
          <tr key={label}>
            <Heading scope="row" className="h-8 text-ink">
              {label}
            </Heading>
            <Cell number className="py-1">
              {format(size)}
            </Cell>
            {later.map((i) => {
              const people = returned[i]
              if (people === undefined || !size) return <Cell key={i} />
              if (people === null)
                return (
                  <Cell key={i} className="px-2 py-1 text-center whitespace-nowrap text-ink-soft">
                    {t.ongoing}
                  </Cell>
                )
              const share = people / size
              return (
                <Cell
                  key={i}
                  title={t.of(format(people), format(size))}
                  className={cn("px-2 py-1 text-center", heat[Math.min(4, Math.floor(share * 5))])}
                >
                  {format(Math.round(share * 100) / 100, "percent")}
                </Cell>
              )
            })}
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
