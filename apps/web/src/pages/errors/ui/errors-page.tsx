import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"

import { useFilters } from "@/features/filters"
import { usePeoplePanel } from "@/features/people-panel"
import { api, type Issue, type Project, type Status, statuses } from "@/shared/api"
import { useText, useTime } from "@/shared/i18n"
import { Failed, Loading, PageHeader } from "@/shared/ui"
import { Badge } from "@openanalytics/ui/components/badge"
import { Card } from "@openanalytics/ui/components/card"
import { Empty } from "@openanalytics/ui/components/empty"
import { Sparkline } from "@openanalytics/ui/components/sparkline"
import { Cell, Heading, Row, Table } from "@openanalytics/ui/components/table"
import { Tab, TabList, TabPanel, Tabs } from "@openanalytics/ui/components/tabs"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { parseErrors } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function ErrorsPage({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { status = "open" } = parseErrors(useSearch({ strict: false }))
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={t.title} />
      <Card>
        <Tabs
          value={status}
          onValueChange={(next: Status) =>
            navigate({ to: ".", search: (previous) => ({ ...previous, status: next }) })
          }
        >
          <TabList>
            {statuses.map((one) => (
              <Tab key={one} value={one}>
                {t.statuses[one]}
              </Tab>
            ))}
          </TabList>
          <TabPanel value={status}>
            <Errors project={project} status={status} />
          </TabPanel>
        </Tabs>
      </Card>
    </>
  )
}

function Errors({ project, status }: { project: Project; status: Status }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { period, filters } = useFilters()
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    ...api.errors.queryOptions({ input: { project: project.id, period, filters, status } }),
    placeholderData: keepPreviousData,
  })
  if (!data && isError) return <Failed onRetry={refetch} />
  if (!data) return <Loading />
  if (!data.errors.length) return <Empty title={t.none[status]} />
  return (
    <div className={isPlaceholderData ? "opacity-50" : undefined}>
      <Table>
        <thead>
          <Row>
            <Heading>{t.error}</Heading>
            <Heading className="max-lg:hidden">{t.days}</Heading>
            <Heading number className="max-sm:hidden">
              {t.times}
            </Heading>
            <Heading number>{t.people}</Heading>
            <Heading className="max-xl:hidden">{t.versions}</Heading>
            <Heading number className="max-md:hidden">
              {t.lastSeen}
            </Heading>
          </Row>
        </thead>
        <tbody>
          {data.errors.map((issue) => (
            <ErrorRow key={issue.id} project={project} issue={issue} />
          ))}
        </tbody>
      </Table>
      {data.total > data.errors.length && (
        <p className="border-t px-4 py-2 text-xs text-ink-soft">
          {t.top(format(data.errors.length), format(data.total))}
        </p>
      )}
    </div>
  )
}

function ErrorRow({ project, issue }: { project: Project; issue: Issue & { daily: number[] } }) {
  const t = useText({ en, ko })
  const { t: words, format } = useLocale()
  const { moment } = useTime(project.timeZone)
  const { open } = usePeoplePanel()
  const { id, untrusted, location, returned, times, people, daily, lastSeen } = issue
  const versions = [...new Set([issue.firstVersion, issue.lastVersion])].filter(Boolean)
  return (
    <Row>
      <Cell className="w-full max-w-0">
        <div className="flex items-center gap-2">
          <Link
            to="/p/$project/errors/$issue"
            params={{ project: project.id, issue: String(id) }}
            className="truncate rounded-sm font-semibold underline-offset-4 focus-pen hover:underline"
          >
            {untrusted.type}
          </Link>
          {returned && <Badge tone="caution">{t.returned}</Badge>}
        </div>
        <div className="truncate" title={untrusted.message}>
          {untrusted.message}
        </div>
        {location && (
          <div className="truncate font-mono text-xs text-ink-soft">
            {location.file}:{location.line}
          </div>
        )}
      </Cell>
      <Cell className="max-lg:hidden">
        <Sparkline label={t.daily(format(times))} values={daily} />
      </Cell>
      <Cell number className="max-sm:hidden">
        {format(times)}
      </Cell>
      <Cell number>
        <button
          type="button"
          aria-label={words.peopleCount(format(people))}
          onClick={() => open({ did: [`error?id=${id}`] })}
          className="rounded-sm underline-offset-4 focus-pen hover:underline"
        >
          {format(people)}
        </button>
      </Cell>
      <Cell className="max-w-40 truncate max-xl:hidden">{versions.join(" – ") || "–"}</Cell>
      <Cell number className="max-md:hidden">
        <time dateTime={lastSeen}>{moment(lastSeen)}</time>
      </Cell>
    </Row>
  )
}
