import { CalendarIcon } from "lucide-react"

import { useText } from "@/shared/i18n"
import { FilterBar } from "@openanalytics/ui/components/filter-bar"
import { Select } from "@openanalytics/ui/components/select"

import { type FilterName, useFilters } from "../model/search"
import { useFilterText } from "../model/use-filter-text"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { AddFilter } from "./add-filter"

export function Filters({
  project,
  people,
  onPeople,
}: {
  project: string
  people: number | null
  onPeople: () => void
}) {
  const t = useText({ en, ko })
  const text = useFilterText(project)
  const { period, filters, setPeriod, remove } = useFilters()
  return (
    <section aria-label={t.label} className="contents">
      <FilterBar
        period={
          <Select
            label={t.period}
            icon={<CalendarIcon />}
            options={t.periods}
            value={period}
            onValueChange={setPeriod}
          />
        }
        filters={(Object.entries(filters) as [FilterName, string][]).map(([property, value]) => ({
          id: property,
          label: text.name(property),
          value: text.value(property, value),
        }))}
        onRemove={(id) => remove(id as FilterName)}
        add={<AddFilter project={project} />}
        people={people}
        onPeople={onPeople}
      />
    </section>
  )
}
