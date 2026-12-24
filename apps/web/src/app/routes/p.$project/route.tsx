import {
  createFileRoute,
  Link,
  Outlet,
  retainSearchParams,
  type SearchSchemaInput,
} from "@tanstack/react-router"

import { type FilterSearch, parseFilters } from "@/features/filters"
import { useText } from "@/shared/i18n"
import { Failed } from "@/shared/ui"
import { Desk } from "@openanalytics/ui/components/desk"
import { Empty } from "@openanalytics/ui/components/empty"

import { ProjectSidebar } from "../../layout/sidebar"
import { en } from "../../layout/text/en"
import { ko } from "../../layout/text/ko"
import { useProject } from "../../layout/use-project"

export const Route = createFileRoute("/p/$project")({
  validateSearch: (search: Partial<FilterSearch> & SearchSchemaInput) => parseFilters(search),
  search: { middlewares: [retainSearchParams(["period", "filters"])] },
  component: ProjectLayout,
})

function ProjectLayout() {
  const t = useText({ en, ko })
  const { project, projects, isError, refetch } = useProject(Route.useParams().project)
  if (!projects && isError) return <Failed onRetry={refetch} />
  if (!projects) return null
  if (!project)
    return (
      <Empty title={<h1>{t.noProject}</h1>} action={<Link to="/">{t.toProjects}</Link>}>
        {t.noProjectBody}
      </Empty>
    )
  return (
    <Desk sidebar={<ProjectSidebar project={project} projects={projects} />}>
      <title>{`${project.name}, OpenAnalytics`}</title>
      <Outlet key={project.id} />
    </Desk>
  )
}
