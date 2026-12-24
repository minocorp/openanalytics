import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { toPairs } from "@/entities/event"
import { PersonLink } from "@/entities/person"
import { useFilters } from "@/features/filters"
import { api, type Person, type Project, useMe } from "@/shared/api"
import { usePropertyText, useText, useTime } from "@/shared/i18n"
import { Failed, Loading, PageHeader } from "@/shared/ui"
import { Card } from "@openanalytics/ui/components/card"
import { Empty } from "@openanalytics/ui/components/empty"
import { Cell, Heading, Row, Table } from "@openanalytics/ui/components/table"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { useSelection } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Conditions } from "./conditions"
import { Groups, SaveGroup } from "./groups"

export function PeoplePage({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { t: words, format } = useLocale()
  const { canWrite } = useMe()
  const { period, filters } = useFilters()
  const { chosen } = useSelection()
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    ...api.people.queryOptions({
      input: { project: project.id, period, filters, ...chosen, limit: 100 },
    }),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <PageHeader title={t.title}>
        {data && <span className="text-ink-soft">{words.peopleCount(format(data.total))}</span>}
        <div className="ml-auto flex flex-wrap gap-2">
          <Groups project={project.id} />
          {canWrite && <SaveGroup project={project.id} />}
        </div>
      </PageHeader>
      <Conditions project={project.id} />
      <Card>
        {!data && isError ? (
          <Failed onRetry={refetch} />
        ) : !data ? (
          <Loading />
        ) : !data.total ? (
          <Empty title={t.none}>{t.noneBody}</Empty>
        ) : (
          <div className={isPlaceholderData ? "opacity-50" : undefined}>
            <People project={project} people={data.people} />
            {data.total > data.people.length && (
              <p className="border-t px-4 py-2 text-xs text-ink-soft">
                {t.showing(format(data.people.length), format(data.total))}
              </p>
            )}
          </div>
        )}
      </Card>
    </>
  )
}

function People({ project, people }: { project: Project; people: Person[] }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { moment, day } = useTime(project.timeZone)
  const text = usePropertyText()
  return (
    <Table>
      <thead>
        <Row>
          <Heading>{t.person}</Heading>
          <Heading className="max-lg:hidden">{t.properties}</Heading>
          <Heading className="max-xl:hidden">{t.place}</Heading>
          <Heading className="max-xl:hidden">{t.source}</Heading>
          <Heading number className="max-sm:hidden">
            {t.sessions}
          </Heading>
          <Heading number className="max-sm:hidden">
            {t.errors}
          </Heading>
          <Heading number className="max-2xl:hidden">
            {t.firstSeen}
          </Heading>
          <Heading number>{t.lastSeen}</Heading>
        </Row>
      </thead>
      <tbody>
        {people.map((person) => (
          <Row key={person.id}>
            <Cell className="w-full max-w-0 min-w-28">
              <PersonLink project={project.id} person={person} />
            </Cell>
            <Cell className="max-w-48 truncate font-mono text-xs text-ink-soft max-lg:hidden">
              {toPairs(person.properties)
                .map((pair) => pair.join("="))
                .join(" ")}
            </Cell>
            <Cell className="max-w-56 truncate max-xl:hidden">
              {[person.country && text.value("country", person.country), person.browser, person.os]
                .filter(Boolean)
                .join(", ")}
            </Cell>
            <Cell className="max-w-40 truncate max-xl:hidden">
              {text.value("source", person.source)}
            </Cell>
            <Cell number className="max-sm:hidden">
              {format(person.sessions)}
            </Cell>
            <Cell number className="max-sm:hidden">
              {format(person.errors)}
            </Cell>
            <Cell number className="max-2xl:hidden">
              {day(person.firstSeen)}
            </Cell>
            <Cell number>{moment(person.lastSeen)}</Cell>
          </Row>
        ))}
      </tbody>
    </Table>
  )
}
