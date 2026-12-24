import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { Occurrences, toPairs } from "@/entities/event"
import { PersonLink } from "@/entities/person"
import { useFilters } from "@/features/filters"
import { usePeoplePanel } from "@/features/people-panel"
import { api, isRefused, type Project } from "@/shared/api"
import { useText, useTime } from "@/shared/i18n"
import { Failed, Loading, NotFound, PageHeader } from "@/shared/ui"
import { Badge } from "@openanalytics/ui/components/badge"
import { Card } from "@openanalytics/ui/components/card"
import { CopyButton } from "@openanalytics/ui/components/copy-button"
import { Empty } from "@openanalytics/ui/components/empty"
import { Facts } from "@openanalytics/ui/components/facts"
import { LineChart } from "@openanalytics/ui/components/line-chart"
import { StackTrace } from "@openanalytics/ui/components/stack-trace"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { type Details, placeOf } from "../model/details"
import { report } from "../model/report"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Actions } from "./actions"
import { Where } from "./where"

export function ErrorPage({ project, issue }: { project: Project; issue: number }) {
  const t = useText({ en, ko })
  const { period, filters } = useFilters()
  const { data, error, isPlaceholderData, refetch } = useQuery({
    ...api.error.queryOptions({ input: { project: project.id, error: issue, period, filters } }),
    placeholderData: keepPreviousData,
  })
  const back = (
    <Link
      to="/p/$project/errors"
      params={{ project: project.id }}
      className="rounded-sm underline underline-offset-4 focus-pen"
    >
      {t.back}
    </Link>
  )
  if (error && !data)
    return isRefused(error) ? <NotFound action={back} /> : <Failed onRetry={refetch} />
  if (!data) return <Loading />
  const { id, status, returned, resolvedIn, untrusted, latest } = data
  return (
    <>
      <p className="mb-1 text-ink-soft">{back}</p>
      <PageHeader title={untrusted.type}>
        {status === "resolved" ? (
          <Badge tone="good">{resolvedIn ? t.resolvedIn(resolvedIn) : t.resolvedNext}</Badge>
        ) : (
          <Badge>{t.statuses[status]}</Badge>
        )}
        {returned && <Badge tone="caution">{t.returned}</Badge>}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <CopyButton label={t.copy} text={report(data, project.name)} />
          <Actions project={project.id} error={id} status={status} />
        </div>
      </PageHeader>
      <div
        className={`grid gap-4 ${isPlaceholderData ? "opacity-50" : ""}`}
        aria-busy={isPlaceholderData}
      >
        <p className="text-base wrap-anywhere">{untrusted.message}</p>
        <Numbers project={project} error={data} />
        {latest ? (
          <>
            <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
              <Card title={t.stack} padded>
                <StackTrace
                  mapped={latest.mapped}
                  frames={latest.frames.map((frame) => ({
                    function: frame.function,
                    location: placeOf(frame, latest.mapped),
                    library: frame.library,
                    code: frame.code && { ...frame.code, line: frame.line },
                  }))}
                />
              </Card>
              <Card title={t.before} padded>
                {latest.before.length ? (
                  <Occurrences
                    project={project.id}
                    timeZone={project.timeZone}
                    events={latest.before}
                  />
                ) : (
                  <p className="text-ink-soft">{t.nothingBefore}</p>
                )}
              </Card>
            </div>
            <Where error={data} />
            <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
              <Daily error={data} project={project} />
              <Latest project={project} latest={latest} />
            </div>
          </>
        ) : (
          <Empty title={t.none}>{t.noneBody}</Empty>
        )}
      </div>
    </>
  )
}

function Numbers({ project, error }: { project: Project; error: Details }) {
  const t = useText({ en, ko })
  const { t: words, format } = useLocale()
  const { moment } = useTime(project.timeZone)
  const { open } = usePeoplePanel()
  const numbers: [string, ReactNode, string?][] = [
    [
      t.people,
      <button
        key="people"
        type="button"
        aria-label={words.peopleCount(format(error.people))}
        onClick={() => open({ did: [`error?id=${error.id}`] })}
        className="rounded-sm underline-offset-4 focus-pen hover:underline"
      >
        {format(error.people)}
      </button>,
    ],
    [t.times, format(error.times)],
    [t.ended, t.endedOf(format(error.lastThings), format(error.sessions))],
    [t.first, moment(error.firstSeen), error.firstVersion],
    [t.last, moment(error.lastSeen), error.lastVersion],
  ]
  return (
    <Card padded>
      <dl className="flex flex-wrap gap-x-10 gap-y-4">
        {numbers.map(([label, value, version]) => (
          <div key={label}>
            <dt className="text-xs text-ink-soft">{label}</dt>
            <dd className="text-lg font-semibold tracking-tight">{value}</dd>
            {version && <dd className="text-ink-soft">{version}</dd>}
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-soft">{t.notCause}</p>
    </Card>
  )
}

function Latest({ project, latest }: { project: Project; latest: NonNullable<Details["latest"]> }) {
  const t = useText({ en, ko })
  const { moment } = useTime(project.timeZone)
  const { at, person, path, version, browser, os, handled, context } = latest
  return (
    <Card title={t.latest} padded>
      <Facts
        items={[
          [t.when, moment(at)],
          [t.person, <PersonLink key="person" project={project.id} person={person} />],
          [t.page, path],
          [t.version, version || "–"],
          [t.browser, [browser, os].filter(Boolean).join(", ") || "–"],
          [t.caught, handled ? t.yes : t.no],
          ...toPairs(context),
        ]}
      />
    </Card>
  )
}

function Daily({ error, project }: { error: Details; project: Project }) {
  const t = useText({ en, ko })
  const { date } = useTime(project.timeZone)
  const from = Date.parse(error.from)
  return (
    <Card title={t.days}>
      <LineChart
        labels={error.daily.map((_, i) => date(new Date(from + i * 86_400_000).toISOString()))}
        series={[{ name: t.times, values: error.daily, total: error.times }]}
      />
    </Card>
  )
}
