import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"

import { api, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function ProjectCard({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const input = { project: project.id, period: "7d" } as const
  const { data } = useQuery(api.overview.queryOptions({ input }))
  const errors = useQuery(api.errors.queryOptions({ input: { ...input, limit: 200 } })).data
  const newErrors = errors?.errors.filter(
    ({ firstSeen }) => Date.parse(firstSeen) >= Date.parse(errors.from),
  )
  const numbers = [
    [t.visitors, format(data?.metrics.visitors ?? null)],
    [t.activeUsers, format(data?.metrics.active_users ?? null)],
    [t.newErrors, format(newErrors?.length ?? null)],
  ]
  return (
    <Link
      to="/p/$project"
      params={{ project: project.id }}
      className="block h-full rounded-lg border bg-paper p-4 focus-pen hover:bg-wash"
    >
      <h2 className="truncate font-semibold">{project.name}</h2>
      <p className="truncate text-ink-soft">
        {data && !data.lastEventAt ? t.waiting : (project.domains[0] ?? project.id)}
      </p>
      <h3 className="mt-4 mb-1 text-xs text-ink-soft">{t.inWeek}</h3>
      <dl className="flex flex-wrap gap-x-6 gap-y-2">
        {numbers.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ink-soft">{label}</dt>
            <dd className="text-lg font-semibold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </Link>
  )
}
