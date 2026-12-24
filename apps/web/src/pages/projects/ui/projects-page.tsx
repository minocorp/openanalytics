import { useQuery } from "@tanstack/react-query"

import { api, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Failed, PageHeader } from "@/shared/ui"
import { Empty } from "@openanalytics/ui/components/empty"
import { Skeleton } from "@openanalytics/ui/components/skeleton"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { CreateProject } from "./create-project"
import { ProjectCard } from "./project-card"

export function ProjectsPage() {
  const t = useText({ en, ko })
  const { canWrite } = useMe()
  const { data, isError, refetch } = useQuery(api.projects.queryOptions())
  return (
    <>
      <PageHeader title={t.title}>
        {canWrite && !!data?.projects.length && (
          <div className="ml-auto">
            <CreateProject />
          </div>
        )}
      </PageHeader>
      {!data && isError ? (
        <Failed onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="h-30" />
      ) : data.projects.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
          {data.projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty title={t.empty} action={canWrite && <CreateProject />}>
          {canWrite ? t.emptyBody : t.noneToRead}
        </Empty>
      )}
    </>
  )
}
