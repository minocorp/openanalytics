import { cn } from "cn"
import { UsersIcon, XIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@openanalytics/ui/components/button"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export type Filter = { id: string; label: string; value: string }

export function FilterBar({
  period,
  filters,
  onRemove,
  add,
  people,
  onPeople,
  className,
}: {
  period: ReactNode
  filters: Filter[]
  onRemove: (id: string) => void
  add: ReactNode
  people: number | null
  onPeople: () => void
  className?: string
}) {
  const { t, format } = useLocale()
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-b bg-paper px-4 py-2.5 md:sticky md:top-0 md:z-10 md:rounded-t-lg md:px-6",
        className,
      )}
    >
      {period}
      {filters.map(({ id, label, value }) => (
        <span
          key={id}
          className="inline-flex h-control max-w-full items-center gap-0.5 rounded-md bg-pen-wash pr-0.5 pl-2.5"
        >
          <span className="truncate">
            {label} <b className="font-semibold">{value}</b>
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon
            aria-label={t.removeFilter(value)}
            onClick={() => onRemove(id)}
          >
            <XIcon />
          </Button>
        </span>
      ))}
      {add}
      <Button variant="ghost" className="-mx-3 md:ml-auto" onClick={onPeople}>
        <UsersIcon />
        {t.peopleCount(format(people))}
      </Button>
    </div>
  )
}
