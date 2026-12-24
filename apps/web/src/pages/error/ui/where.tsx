import { useFilters } from "@/features/filters"
import type { Property } from "@/shared/api"
import { usePropertyText, useText } from "@/shared/i18n"
import { BarList } from "@openanalytics/ui/components/bar-list"
import { Card } from "@openanalytics/ui/components/card"

import type { Details } from "../model/details"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function Where({ error }: { error: Details }) {
  const t = useText({ en, ko })
  const text = usePropertyText()
  const { add } = useFilters()
  const lists: [string, Property, { value: string; people: number }[]][] = [
    [t.versions, "version", error.versions],
    [t.browsers, "browser", error.browsers],
    [t.pages, "page", error.pages],
  ]
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {lists.map(([title, property, rows]) => (
        <Card key={property} title={title}>
          <BarList
            items={rows.map(({ value, people }) => ({
              id: value,
              label: text.value(property, value),
              value: people,
              rate: people / error.people,
            }))}
            total={error.people}
            columns={[t.people, t.share]}
            onSelect={(value) => add(property, value)}
          />
        </Card>
      ))}
    </div>
  )
}
