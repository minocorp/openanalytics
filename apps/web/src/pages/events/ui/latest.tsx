import { useInfiniteQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { XIcon } from "lucide-react"

import { ActionPicker, summary } from "@/entities/event"
import { PersonLink } from "@/entities/person"
import { useFilters } from "@/features/filters"
import { api, type Project, type Received } from "@/shared/api"
import { usePropertyText, useText, useTime } from "@/shared/i18n"
import { Failed, Loading } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Empty } from "@openanalytics/ui/components/empty"
import { Select } from "@openanalytics/ui/components/select"
import { Cell, Heading, Row, Table } from "@openanalytics/ui/components/table"

import type { EventsSearch } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"

const SIZE = 50

export function Latest({
  project,
  search: { traffic = "real", action },
  onChange,
}: {
  project: Project
  search: EventsSearch
  onChange: (next: EventsSearch) => void
}) {
  const t = useText({ en, ko })
  const { period, filters } = useFilters()
  const { data, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } =
    useInfiniteQuery(
      api.events.infiniteOptions({
        input: (before: string | undefined) => ({
          project: project.id,
          period,
          filters,
          traffic,
          action,
          before,
          limit: SIZE,
        }),
        initialPageParam: undefined,
        getNextPageParam: ({ events }) => (events.length < SIZE ? undefined : events.at(-1)?.at),
        refetchInterval: ({ state }) => (state.data?.pages.length === 1 ? 10_000 : false),
      }),
    )
  const events = data?.pages.flatMap((page) => page.events)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <Select
          label={t.traffic}
          options={t.traffics}
          value={traffic}
          onValueChange={(next) => onChange({ traffic: next })}
        />
        <ActionPicker
          project={project.id}
          label={t.event}
          placeholder={t.every}
          value={action ?? null}
          onValueChange={(next) => onChange({ action: next })}
        />
        {action && (
          <Button
            variant="ghost"
            icon
            aria-label={t.clear}
            onClick={() => onChange({ action: undefined })}
          >
            <XIcon />
          </Button>
        )}
      </div>
      {!events && isError ? (
        <Failed onRetry={refetch} />
      ) : !events ? (
        <Loading />
      ) : !events.length ? (
        <Empty title={t.none}>{t.noneBody}</Empty>
      ) : (
        <>
          <Table>
            <thead>
              <Row>
                <Heading>{t.time}</Heading>
                <Heading>{t.event}</Heading>
                <Heading className="max-sm:hidden">{t.page}</Heading>
                <Heading className="max-md:hidden">{t.person}</Heading>
                <Heading className="max-xl:hidden">{t.place}</Heading>
                <Heading className="max-xl:hidden">{t.version}</Heading>
              </Row>
            </thead>
            <tbody>
              {events.map((event, i) => (
                <EventRow key={i} project={project} event={event} />
              ))}
            </tbody>
          </Table>
          {hasNextPage && (
            <div className="border-t p-3 text-center">
              <Button loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {t.earlier}
              </Button>
            </div>
          )}
        </>
      )}
    </>
  )
}

function EventRow({ project, event }: { project: Project; event: Received }) {
  const { day, clock } = useTime(project.timeZone)
  const text = usePropertyText()
  const { at, name, path, error, person, country, browser, os, version } = event
  return (
    <Row>
      <Cell className="whitespace-nowrap">
        <time dateTime={at} title={day(at)}>
          {clock(at)}
        </time>
      </Cell>
      <Cell className="w-1/2 max-w-0">
        <div className="truncate">
          {error ? (
            <Link
              to="/p/$project/errors/$issue"
              params={{ project: project.id, issue: String(error) }}
              className="rounded-sm font-mono text-bad underline underline-offset-4 focus-pen"
            >
              {name}
            </Link>
          ) : (
            <code className="font-mono">{name}</code>
          )}{" "}
          <span className="text-ink-soft">{summary(event)}</span>
        </div>
      </Cell>
      <Cell className="w-1/4 max-w-0 truncate max-sm:hidden" title={path}>
        {path}
      </Cell>
      <Cell className="max-w-40 max-md:hidden">
        <PersonLink project={project.id} person={person} />
      </Cell>
      <Cell className="max-w-56 truncate max-xl:hidden">
        {[country && text.value("country", country), browser, os].filter(Boolean).join(", ")}
      </Cell>
      <Cell className="max-w-32 truncate max-xl:hidden">{version || "–"}</Cell>
    </Row>
  )
}
