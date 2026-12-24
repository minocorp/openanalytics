import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { ActionList, useActionText } from "@/entities/event"
import { useFilters } from "@/features/filters"
import { usePeoplePanel } from "@/features/people-panel"
import { api, type Project } from "@/shared/api"
import { usePropertyText, useText } from "@/shared/i18n"
import { Card } from "@openanalytics/ui/components/card"
import { Empty } from "@openanalytics/ui/components/empty"
import { Field } from "@openanalytics/ui/components/field"
import { Funnel as Chart } from "@openanalytics/ui/components/funnel"
import { Select } from "@openanalytics/ui/components/select"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { useQuestion } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Answer, Notes } from "./answer"
import { SplitField } from "./split-field"

const WITHIN = 14
const DAYS = [1, 7, WITHIN, 30, 90]

export function Funnel({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { period, filters } = useFilters()
  const { question, ask } = useQuestion()
  const { open } = usePeoplePanel()
  const text = useActionText()
  const values = usePropertyText()
  const { steps = [], within = WITHIN, by } = question
  const isReady = steps.length > 1
  const query = useQuery({
    ...api.funnel.queryOptions({
      input: { project: project.id, period, filters, steps, within, by },
    }),
    enabled: isReady,
    placeholderData: keepPreviousData,
  })
  const days = [...new Set([...DAYS, within])].sort((a, b) => a - b)
  return (
    <>
      <Card padded>
        <div className="grid gap-4">
          <section className="grid gap-1">
            <h2 className="font-medium">{t.steps}</h2>
            <ActionList
              project={project.id}
              label={t.step}
              actions={steps}
              least={2}
              most={8}
              onChange={(next) => ask({ steps: next.length ? next : undefined })}
            />
          </section>
          <div className="flex flex-wrap items-end gap-4">
            <Field label={t.within}>
              <Select
                options={Object.fromEntries(
                  days.map((count) => [String(count), t.days(format(count))]),
                )}
                value={String(within)}
                onValueChange={(next) => ask({ within: Number(next) })}
              />
            </Field>
            <SplitField value={by} onChange={(next) => ask({ by: next })} />
          </div>
        </div>
      </Card>
      {!isReady ? (
        <Card>
          <Empty title={t.needsSteps}>{t.needsStepsBody}</Empty>
        </Card>
      ) : (
        <Answer query={query} isEmpty={({ series }) => !series[0].people[0]}>
          {({ steps, series }) => {
            const shown = series.length > 1 ? series.slice(1) : series
            return (
              <>
                <Card>
                  <Chart
                    steps={steps.map(text.write)}
                    series={shown.map(({ value, people, seconds }) => ({
                      name:
                        value === undefined
                          ? t.everyone
                          : value === null
                            ? t.other
                            : values.value(by!, value),
                      counts: people,
                      seconds,
                      rest: value === null,
                    }))}
                    onSelect={({ step, series: i, who }) => {
                      const { value } = shown[i]
                      return open({
                        did: steps.slice(0, step + 1),
                        within,
                        ...(who === "dropped" && { stopped: true }),
                        ...(by && typeof value === "string" && { filters: { [by]: value } }),
                      })
                    }}
                  />
                </Card>
                <Notes>{t.notReason}</Notes>
              </>
            )
          }}
        </Answer>
      )}
    </>
  )
}
