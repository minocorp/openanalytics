import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useNavigate, useSearch } from "@tanstack/react-router"

import { useFilters } from "@/features/filters"
import { Install } from "@/features/install"
import { api, type MetricId, metrics, type Project, type Scope } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Failed, PageHeader } from "@/shared/ui"
import { Card } from "@openanalytics/ui/components/card"
import { CopyButton } from "@openanalytics/ui/components/copy-button"
import { Empty } from "@openanalytics/ui/components/empty"
import { LineChart } from "@openanalytics/ui/components/line-chart"
import { Metrics } from "@openanalytics/ui/components/metrics"
import { Skeleton } from "@openanalytics/ui/components/skeleton"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { formats, type Overview, rateFor, report } from "../model/report"
import { parseOverview } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Breakdown } from "./breakdown"

export function OverviewPage({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { period, filters } = useFilters()
  const scope = { project: project.id, period, filters }
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    ...api.overview.queryOptions({ input: { ...scope, daily: true } }),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) => (state.data && !state.data.metrics.sessions ? 5_000 : false),
  })
  const online = useQuery(
    api.online.queryOptions({ input: { project: project.id, filters }, refetchInterval: 15_000 }),
  )
  const hasNumbers = !!data?.metrics.sessions
  const isNew = data && !data.before && !Object.keys(filters).length

  return (
    <>
      <PageHeader title={t.title}>
        {hasNumbers ? (
          <>
            <span className="flex items-center gap-2 text-ink-soft">
              <span
                className={`size-2 rounded-full ${online.data?.people ? "bg-good" : "bg-rule-strong"}`}
              />
              {t.online(format(online.data?.people ?? null))}
            </span>
            {!isPlaceholderData && (
              <div className="ml-auto">
                <CopyButton
                  label={t.copy}
                  text={report(data, project.name, filters, location.href)}
                />
              </div>
            )}
          </>
        ) : null}
      </PageHeader>
      {hasNumbers ? (
        <div className={isPlaceholderData ? "opacity-50" : undefined} aria-busy={isPlaceholderData}>
          <Numbers data={data} scope={scope} />
        </div>
      ) : isNew ? (
        <div className="mx-auto max-w-xl py-6">
          <h2 className="text-lg mb-3 font-semibold">{t.noVisits}</h2>
          <Install project={project} />
        </div>
      ) : data ? (
        <Empty title={t.nobody}>{t.nobodyBody}</Empty>
      ) : isError ? (
        <Failed onRetry={refetch} />
      ) : (
        <div className="grid gap-4">
          <Skeleton className="h-25" />
          <Skeleton className="h-80" />
        </div>
      )}
    </>
  )
}

function Numbers({ data, scope }: { data: Overview; scope: Scope }) {
  const t = useText({ en, ko })
  const { locale } = useLocale()
  const { metric = "visitors" } = parseOverview(useSearch({ strict: false }))
  const navigate = useNavigate()
  const date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" })
  const daily = data.daily ?? []
  const labels = daily.map(({ day }) => date.format(new Date(day)))
  const lines = (id: MetricId) => ({
    format: formats[id],
    series: [
      { name: t.metrics[id], values: daily.map((day) => day.metrics[id]), total: data.metrics[id] },
      ...(data.before
        ? [
            {
              name: t.before,
              values: daily.map((day) => day.before?.[id] ?? null),
              total: data.before[id],
              muted: true,
            },
          ]
        : []),
    ],
  })
  return (
    <div className="grid gap-4">
      <Card>
        <Metrics
          items={metrics.map((id) => ({
            id,
            label: t.metrics[id],
            value: data.metrics[id],
            before: data.before?.[id] ?? null,
            format: formats[id],
            lowerIsBetter: id === "bounce_rate",
          }))}
          smallSample={data.smallSample}
          selected={metric}
          onSelect={(id) =>
            navigate({
              to: ".",
              search: (previous) => ({ ...previous, metric: id as MetricId }),
              replace: true,
            })
          }
        />
        <LineChart
          labels={labels}
          {...lines(metric)}
          below={lines(metric === "error_free_sessions" ? "visitors" : "error_free_sessions")}
          markers={data.releases.map(({ version, day }) => ({
            label: date.format(new Date(day)),
            text: t.released(version),
          }))}
        />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown scope={scope} metric={metric} tabs={["page", "entry_page", "exit_page"]} />
        <Breakdown scope={scope} metric={metric} tabs={["source", "campaign"]} />
        <Breakdown scope={scope} metric={metric} tabs={["country"]} />
        <Breakdown scope={scope} metric={metric} tabs={["browser", "os", "device", "version"]} />
      </div>
      <p className="text-xs text-ink-soft">
        {t.note(labels[0], labels.at(-1)!, data.timeZone)}{" "}
        {!data.recognizesReturning && t.oncePerDay} {t.notCause}{" "}
        {data.smallSample && data.before && t.small}{" "}
        {rateFor(metric) === "error_free_sessions" && t.moreErrors}
      </p>
    </div>
  )
}
