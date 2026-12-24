import { useQuery } from "@tanstack/react-query"
import { ListFilterIcon } from "lucide-react"
import { useState } from "react"

import { api } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Combobox } from "@openanalytics/ui/components/combobox"
import { Field } from "@openanalytics/ui/components/field"
import { Popover } from "@openanalytics/ui/components/popover"
import { Select } from "@openanalytics/ui/components/select"

import { type FilterName, useFilters } from "../model/search"
import { useFilterText } from "../model/use-filter-text"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function AddFilter({ project }: { project: string }) {
  const t = useText({ en, ko })
  const text = useFilterText(project)
  const { period, filters, add } = useFilters()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<FilterName>("page")
  const { data } = useQuery({
    ...api.breakdown.queryOptions({
      input: { project, period, filters, by: filter === "group" ? "page" : filter, limit: 1000 },
    }),
    enabled: open && filter !== "group",
  })
  const stored =
    filter === "group" ? text.groups.map(({ id }) => id) : data?.rows.map(({ value }) => value)
  const values = new Map(stored?.map((value) => [text.value(filter, value), value]))
  return (
    <Popover
      label={t.addLabel}
      open={open}
      onOpenChange={setOpen}
      className="grid gap-3"
      trigger={
        <Button>
          <ListFilterIcon />
          {t.add}
        </Button>
      }
    >
      <Field label={t.property}>
        <Select options={text.names} value={filter} onValueChange={setFilter} className="w-full" />
      </Field>
      <Field label={t.value}>
        <Combobox
          key={filter}
          placeholder={t.chooseValue}
          options={[...values.keys()]}
          value={null}
          onValueChange={(label) => {
            void add(filter, values.get(label)!)
            setOpen(false)
          }}
          className="w-full"
        />
      </Field>
    </Popover>
  )
}
