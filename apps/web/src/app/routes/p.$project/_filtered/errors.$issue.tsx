import { createFileRoute } from "@tanstack/react-router"

import { ErrorPage } from "@/pages/error"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/errors/$issue")({
  component: Issue,
})

function Issue() {
  const { project: id, issue } = Route.useParams()
  const { project } = useProject(id)
  return project && <ErrorPage key={issue} project={project} issue={Number(issue)} />
}
