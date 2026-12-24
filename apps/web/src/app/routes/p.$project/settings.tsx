import { createFileRoute } from "@tanstack/react-router"

import { ProjectSettingsPage } from "@/pages/project-settings"
import { Paper } from "@openanalytics/ui/components/desk"

import { useProject } from "../../layout/use-project"

export const Route = createFileRoute("/p/$project/settings")({ component: Settings })

function Settings() {
  const { project } = useProject(Route.useParams().project)
  return <Paper>{project && <ProjectSettingsPage project={project} />}</Paper>
}
