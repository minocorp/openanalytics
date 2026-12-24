import { createFileRoute } from "@tanstack/react-router"

import { PersonPage } from "@/pages/person"
import { Paper } from "@openanalytics/ui/components/desk"

import { useProject } from "../../layout/use-project"

export const Route = createFileRoute("/p/$project/people/$person")({ component: Person })

function Person() {
  const { project: id, person } = Route.useParams()
  const { project } = useProject(id)
  return <Paper>{project && <PersonPage key={person} project={project} id={person} />}</Paper>
}
