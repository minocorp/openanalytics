import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router"

import { parsePeople, PeoplePage, type PeopleSearch } from "@/pages/people"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/people/")({
  validateSearch: (search: PeopleSearch & SearchSchemaInput) => parsePeople(search),
  component: People,
})

function People() {
  const { project } = useProject(Route.useParams().project)
  return project && <PeoplePage project={project} />
}
