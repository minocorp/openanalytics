import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { ActionPicker, ANY_PAGE, useActions } from "@/entities/event"
import { useFilters } from "@/features/filters"
import { api, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { BarList } from "@openanalytics/ui/components/bar-list"
import { Card } from "@openanalytics/ui/components/card"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { useQuestion } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Answer, Notes } from "./answer"

const EDGE = "?"

export function Paths({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { t: words, format } = useLocale()
  const { period, filters } = useFilters()
  const { question, ask } = useQuestion()
  const { actions, isReady } = useActions(project.id)
  const action =
    question.action ??
    (isReady ? (actions.find((one) => one.startsWith("/") && one !== ANY_PAGE) ?? "/") : undefined)
  const query = useQuery({
    ...api.paths.queryOptions({
      input: { project: project.id, period, filters, action: action ?? "/" },
    }),
    enabled: action !== undefined,
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <Card padded>
        <div className="grid gap-1">
          <span className="font-medium">{t.around}</span>
          <ActionPicker
            project={project.id}
            label={t.around}
            value={action ?? null}
            onValueChange={(next) => ask({ action: next })}
          />
        </div>
      </Card>
      <Answer query={query} isEmpty={({ times }) => !times}>
        {({ times, people, before, after }) => (
          <>
            <p>{t.happened(format(times), words.peopleCount(format(people)))}</p>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {(
                [
                  [t.before, before, t.started],
                  [t.after, after, t.ended],
                ] as const
              ).map(([title, steps, edge]) => (
                <Card key={title} title={title}>
                  <BarList
                    items={steps.map((step) => ({
                      id: step.action ?? EDGE,
                      label: step.action ?? edge,
                      value: step.times,
                      rate: step.times / times,
                      fixed: step.action === null,
                    }))}
                    total={times}
                    limit={20}
                    columns={[t.times, t.share]}
                    onSelect={(next) => ask({ action: next })}
                  />
                </Card>
              ))}
            </div>
            <Notes>{t.notReason}</Notes>
          </>
        )}
      </Answer>
    </>
  )
}
