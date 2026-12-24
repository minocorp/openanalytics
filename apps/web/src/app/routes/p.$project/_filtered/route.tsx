import { createFileRoute, Outlet, type SearchSchemaInput } from "@tanstack/react-router"

import { Filters, useFilters } from "@/features/filters"
import {
  parseWho,
  PeoplePanel,
  usePeople,
  usePeoplePanel,
  type WhoSearch,
} from "@/features/people-panel"
import { Paper } from "@openanalytics/ui/components/desk"

import { useProject } from "../../../layout/use-project"

export const Route = createFileRoute("/p/$project/_filtered")({
  validateSearch: (search: WhoSearch & SearchSchemaInput) => parseWho(search),
  component: FilteredLayout,
})

function FilteredLayout() {
  const { project } = useProject(Route.useParams().project)
  const { period, filters } = useFilters()
  const { open } = usePeoplePanel()
  const scope = { project: Route.useParams().project, period, filters }
  const people = usePeople(scope)
  return (
    <>
      <Paper
        bar={
          <Filters
            project={scope.project}
            people={people.data?.total ?? null}
            onPeople={() => open({})}
          />
        }
      >
        <Outlet />
      </Paper>
      <PeoplePanel scope={scope} timeZone={project?.timeZone ?? "UTC"} />
    </>
  )
}
