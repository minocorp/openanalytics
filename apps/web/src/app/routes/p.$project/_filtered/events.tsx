import { createFileRoute, type SearchSchemaInput } from "@tanstack/react-router"

import { EventsPage, type EventsSearch, parseEvents } from "@/pages/events"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered/events")({
  validateSearch: (search: EventsSearch & SearchSchemaInput) => parseEvents(search),
  component: Events,
})

function Events() {
  const { project } = useProject(Route.useParams().project)
  return project && <EventsPage project={project} />
}
