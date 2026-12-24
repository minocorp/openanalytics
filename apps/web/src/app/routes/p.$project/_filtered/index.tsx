import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router"

import { OverviewPage, type OverviewSearch, parseOverview } from "@/pages/overview"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/")({
  validateSearch: (search: OverviewSearch & SearchSchemaInput) => parseOverview(search),
  component: Overview,
})

function Overview() {
  const { project } = useProject(Route.useParams().project)
  return project && <OverviewPage project={project} />
}
