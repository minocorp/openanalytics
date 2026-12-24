import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { ActionList, ANY_PAGE, useActions, useActionText } from "@/entities/event"
import { useFilters } from "@/features/filters"
import { api, type Project } from "@/shared/api"
import { usePropertyText, useText, useTime } from "@/shared/i18n"
import { Card } from "@openanalytics/ui/components/card"
import { Combobox } from "@openanalytics/ui/components/combobox"
import { Empty } from "@openanalytics/ui/components/empty"
import { Field } from "@openanalytics/ui/components/field"
import { LineChart } from "@openanalytics/ui/components/line-chart"
import { Segmented } from "@openanalytics/ui/components/segmented"
import { Select } from "@openanalytics/ui/components/select"

import { useQuestion } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Answer, Notes } from "./answer"
import { SplitField } from "./split-field"

export function Trend({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { period, filters } = useFilters()
  const { question, ask } = useQuestion()
  const { events } = useActions(project.id)
  const text = useActionText()
  const values = usePropertyText()
  const { date, moment } = useTime(project.timeZone)
  const { actions = [ANY_PAGE], measure = "people", property, unit = "day" } = question
  const by = actions.length === 1 ? question.by : undefined
  const adds = measure === "sum" || measure === "average"
  const numbers = events
    .filter(({ name }) => actions.some((action) => action.split("?", 1)[0] === name))
    .flatMap(({ properties }) => properties)
    .filter(({ type }) => type === "number")
    .map(({ name }) => name)
  const isReady = !adds || property !== undefined
  const query = useQuery({
    ...api.trend.queryOptions({
      input: {
        project: project.id,
        period,
        filters,
        actions,
        measure,
        ...(adds && { property }),
        unit,
        by,
      },
    }),
    enabled: isReady,
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <Card padded>
        <div className="grid gap-4">
          <section className="grid gap-1">
            <h2 className="font-medium">{t.what}</h2>
            <ActionList
              project={project.id}
              label={t.action}
              actions={actions}
              least={1}
              most={5}
              onChange={(next) => ask({ actions: next.length ? next : undefined })}
            />
          </section>
          <div className="flex flex-wrap items-end gap-4">
            <Field label={t.measure}>
              <Select
                options={t.measures}
                value={measure}
                onValueChange={(next) => ask({ measure: next })}
              />
            </Field>
            {adds && (
              <Field label={t.property}>
                <Combobox
                  code
                  free
                  options={[...new Set(numbers)]}
                  placeholder={t.chooseProperty}
                  value={property ?? null}
                  onValueChange={(next) => ask({ property: next })}
                  className="w-44"
                />
              </Field>
            )}
            <div className="grid gap-1">
              <span className="font-medium">{t.unit}</span>
              <Segmented
                label={t.unit}
                options={t.units}
                value={unit}
                onValueChange={(next) => ask({ unit: next })}
              />
            </div>
            {actions.length === 1 && (
              <SplitField value={by} onChange={(next) => ask({ by: next })} />
            )}
          </div>
        </div>
      </Card>
      {!isReady ? (
        <Card>
          <Empty title={t.needsProperty}>{!numbers.length && t.noNumbers}</Empty>
        </Card>
      ) : (
        <Answer query={query} isEmpty={({ series }) => series.every(({ total }) => !total)}>
          {({ times, series, timeZone }) => (
            <>
              <Card>
                <LineChart
                  labels={times.map(unit === "hour" ? moment : date)}
                  series={series.map(({ action, value, total, points }) => ({
                    name:
                      value === undefined
                        ? text.write(action)
                        : value === null
                          ? t.other
                          : values.value(by!, value),
                    values: points,
                    total,
                    muted: value === null,
                  }))}
                />
              </Card>
              <Notes>
                {timeZone}. {t.partly} {series.length > 1 && t.notCause}
              </Notes>
            </>
          )}
        </Answer>
      )}
    </>
  )
}
