import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"

import { Occurrences, toPairs } from "@/entities/event"
import { usePersonName } from "@/entities/person"
import { api, isRefused, type Project, useMe } from "@/shared/api"
import { usePropertyText, useText, useTime } from "@/shared/i18n"
import { Confirm, Failed, Loading, NotFound, PageHeader } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Card } from "@openanalytics/ui/components/card"
import { Facts } from "@openanalytics/ui/components/facts"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"

const MOST = 300

export function PersonPage({ project, id }: { project: Project; id: string }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { moment } = useTime(project.timeZone)
  const text = usePropertyText()
  const nameOf = usePersonName()
  const { canWrite } = useMe()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useInfiniteQuery(
    api.person.infiniteOptions({
      input: (before: string | undefined) => ({ project: project.id, person: id, before }),
      initialPageParam: undefined,
      getNextPageParam: ({ more, visits }) => (more ? visits.at(-1)?.startedAt : undefined),
    }),
  )
  const { mutateAsync } = useMutation(
    api.deletePerson.mutationOptions({
      onSuccess: async () => {
        await navigate({ to: "/p/$project/people", params: { project: project.id } })
        queryClient.removeQueries({ queryKey: api.person.key() })
        await queryClient.invalidateQueries()
      },
    }),
  )
  const back = (
    <Link
      to="/p/$project/people"
      params={{ project: project.id }}
      className="rounded-sm underline underline-offset-4 focus-pen"
    >
      {t.back}
    </Link>
  )
  const place = (visit: { country: string; browser: string; os: string }) =>
    [visit.country && text.value("country", visit.country), visit.browser, visit.os]
      .filter(Boolean)
      .join(", ")
  if (error && !data)
    return isRefused(error) ? <NotFound action={back} /> : <Failed onRetry={refetch} />
  if (!data) return <Loading />
  const [person] = data.pages
  const properties = toPairs(person.properties)
  return (
    <>
      <p className="mb-1 text-ink-soft">{back}</p>
      <PageHeader title={nameOf(person)}>
        {canWrite && (
          <div className="ml-auto">
            <Confirm
              size="md"
              action={t.delete}
              title={t.deleteTitle}
              body={t.deleteBody}
              onConfirm={() => mutateAsync({ project: project.id, person: id })}
            />
          </div>
        )}
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
        <div className="grid gap-4">
          <Card padded>
            <Facts
              items={[
                [t.lastSeen, moment(person.lastSeen)],
                [t.firstSeen, moment(person.firstSeen)],
                [t.sessions, format(person.sessions)],
                [t.errors, format(person.errors)],
                [t.source, text.value("source", person.source)],
                [t.place, place(person) || "–"],
              ]}
            />
          </Card>
          {properties.length > 0 && (
            <Card title={t.properties} padded>
              <Facts items={properties} />
            </Card>
          )}
        </div>
        <div className="grid gap-4">
          {data.pages
            .flatMap(({ visits }) => visits)
            .map(({ startedAt, seconds, source, version, events, ...visit }) => (
              <Card
                key={startedAt}
                padded
                title={moment(startedAt)}
                action={<span className="text-ink-soft">{format(seconds, "duration")}</span>}
              >
                <p className="mb-2 text-ink-soft">
                  {[place(visit), version, source && t.from(source)].filter(Boolean).join(" · ")}
                </p>
                {events.length ? (
                  <>
                    <Occurrences project={project.id} timeZone={project.timeZone} events={events} />
                    {events.length === MOST && (
                      <p className="mt-2 text-xs text-ink-soft">{t.cut(format(MOST))}</p>
                    )}
                  </>
                ) : (
                  <p>{t.nothing}</p>
                )}
              </Card>
            ))}
          {hasNextPage && (
            <Button
              loading={isFetchingNextPage}
              onClick={() => fetchNextPage()}
              className="justify-self-center"
            >
              {t.earlier}
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
