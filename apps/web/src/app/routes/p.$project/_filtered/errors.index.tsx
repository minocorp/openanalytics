import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router"

import { ErrorsPage, type ErrorsSearch, parseErrors } from "@/pages/errors"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/errors/")({
  validateSearch: (search: ErrorsSearch & SearchSchemaInput) => parseErrors(search),
  component: Errors,
})

function Errors() {
  const { project } = useProject(Route.useParams().project)
  return project && <ErrorsPage project={project} />
}
