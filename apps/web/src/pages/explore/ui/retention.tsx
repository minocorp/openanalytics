import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { XIcon } from "lucide-react"

import { ActionPicker, useActionText } from "@/entities/event"
import { useFilters } from "@/features/filters"
import { api, type Project } from "@/shared/api"
import { useText, useTime } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Card } from "@openanalytics/ui/components/card"
import { RetentionGrid } from "@openanalytics/ui/components/retention-grid"

import { useQuestion } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Answer, Notes } from "./answer"

export function Retention({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { period, filters } = useFilters()
  const { question, ask } = useQuestion()
  const { date } = useTime(project.timeZone)
  const { first, back } = question
  const query = useQuery({
    ...api.retention.queryOptions({ input: { project: project.id, period, filters, first, back } }),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <Card padded>
        <div className="flex flex-wrap gap-4">
          <Choice
            project={project.id}
            label={t.first}
            action={first}
            onChange={(next) => ask({ first: next })}
          />
          <Choice
            project={project.id}
            label={t.back}
            action={back}
            onChange={(next) => ask({ back: next })}
          />
        </div>
      </Card>
      <Answer query={query} isEmpty={({ cohorts }) => cohorts.every(({ people }) => !people)}>
        {({ unit, cohorts }) => (
          <>
            <Card>
              <RetentionGrid
                unit={unit}
                cohorts={cohorts.map(({ from, people, returned }) => ({
                  label: date(from),
                  size: people,
                  returned,
                }))}
              />
            </Card>
            <Notes>{t.signedInOnly}</Notes>
          </>
        )}
      </Answer>
    </>
  )
}

function Choice({
  project,
  label,
  action,
  onChange,
}: {
  project: string
  label: string
  action: string | undefined
  onChange: (action: string | undefined) => void
}) {
  const t = useText({ en, ko })
  const text = useActionText()
  return (
    <div className="grid gap-1">
      <span className="font-medium">{label}</span>
      <div className="flex items-center">
        <ActionPicker
          project={project}
          label={label}
          placeholder={t.anyVisit}
          value={action ?? null}
          onValueChange={onChange}
        />
        {action && (
          <Button
            variant="ghost"
            size="sm"
            icon
            aria-label={t.reset(text.write(action))}
            onClick={() => onChange(undefined)}
          >
            <XIcon />
          </Button>
        )}
      </div>
    </div>
  )
}
