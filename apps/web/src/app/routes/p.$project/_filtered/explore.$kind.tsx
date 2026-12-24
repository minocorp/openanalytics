import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router"

import { ExplorePage, type ExploreSearch, isKind, parseExplore } from "@/pages/explore"
import { NotFound } from "@/shared/ui"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/explore/$kind")({
  validateSearch: (search: ExploreSearch & SearchSchemaInput) => parseExplore(search),
  component: Explore,
})

function Explore() {
  const { project: id, kind } = Route.useParams()
  const { project } = useProject(id)
  if (!isKind(kind)) return <NotFound />
  return project && <ExplorePage key={kind} project={project} kind={kind} />
}
