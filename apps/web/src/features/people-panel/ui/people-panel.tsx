import { Link } from "@tanstack/react-router"

import { PersonLink } from "@/entities/person"
import type { Scope } from "@/shared/api"
import { usePropertyText, useText, useTime } from "@/shared/i18n"
import { Failed, Loading } from "@/shared/ui"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { Empty } from "@openanalytics/ui/components/empty"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { usePeople } from "../model/use-people"
import { usePeoplePanel } from "../model/who"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function PeoplePanel({ scope, timeZone }: { scope: Scope; timeZone: string }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { moment } = useTime(timeZone)
  const text = usePropertyText()
  const { who, close } = usePeoplePanel()
  const { data: latest, isPlaceholderData, isError, refetch } = usePeople(scope, who)
  const data = isPlaceholderData ? undefined : latest
  const isCut = data && data.total > data.people.length
  return (
    <Dialog
      placement="side"
      open={who !== undefined}
      onOpenChange={(open) => !open && close()}
      title={t.title(format(data?.total ?? null))}
      description={isCut ? t.showing(format(data.people.length)) : undefined}
    >
      {!data && isError ? (
        <Failed onRetry={refetch} />
      ) : !data ? (
        <Loading />
      ) : data.total === 0 ? (
        <Empty title={t.empty}>{t.emptyBody}</Empty>
      ) : (
        <>
          <Link
            to="/p/$project/people"
            params={{ project: scope.project }}
            search={{
              period: scope.period,
              ...who,
              filters: { ...scope.filters, ...who?.filters },
            }}
            className="rounded-sm underline underline-offset-4 focus-pen"
          >
            {t.seeAll}
          </Link>
          <ul className="mt-2 divide-y">
            {data.people.map(({ country, browser, os, sessions, lastSeen, ...person }) => (
              <li key={person.id} className="grid grid-cols-[1fr_auto] gap-x-4 py-2">
                <PersonLink project={scope.project} person={person} />
                <time dateTime={lastSeen}>{moment(lastSeen)}</time>
                <span className="truncate text-ink-soft">
                  {[country && text.value("country", country), browser, os]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                <span className="text-right text-ink-soft">{t.sessions(format(sessions))}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  )
}
