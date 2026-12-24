import { useQuery } from "@tanstack/react-query"

import { api, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { CopyField } from "@openanalytics/ui/components/copy-button"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function Install({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { locale } = useLocale()
  const { data } = useQuery(
    api.checkInstall.queryOptions({ input: { project: project.id }, refetchInterval: 3_000 }),
  )
  const last = data?.lastEvent
  const time = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: project.timeZone,
  })
  return (
    <div className="grid gap-3 text-left">
      <p>{t.how}</p>
      <CopyField text={project.snippet} />
      <p role="status" className="flex gap-2 text-ink-soft">
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${last ? "bg-good" : "bg-pen"}`} />
        <span className="min-w-0 wrap-anywhere">
          {!last
            ? t.waiting
            : last.traffic !== "real"
              ? t[last.traffic]
              : `${t.receiving}. ${t.last(last.path, time.format(new Date(last.at)))}`}
        </span>
      </p>
    </div>
  )
}
