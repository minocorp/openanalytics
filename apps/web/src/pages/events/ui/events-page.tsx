import { useNavigate, useSearch } from "@tanstack/react-router"

import type { Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { PageHeader } from "@/shared/ui"
import { Card } from "@openanalytics/ui/components/card"
import { Tab, TabList, TabPanel, Tabs } from "@openanalytics/ui/components/tabs"

import { type EventsSearch, parseEvents } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Latest } from "./latest"
import { Names } from "./names"

export function EventsPage({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const search = parseEvents(useSearch({ strict: false }))
  const navigate = useNavigate()
  const change = (next: EventsSearch) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...next }) })
  return (
    <>
      <PageHeader title={t.title} />
      <Card>
        <Tabs
          value={search.view ?? "latest"}
          onValueChange={(view) => change({ view: view === "names" ? view : undefined })}
        >
          <TabList>
            <Tab value="latest">{t.latest}</Tab>
            <Tab value="names">{t.names}</Tab>
          </TabList>
          <TabPanel value="latest">
            <Latest project={project} search={search} onChange={change} />
          </TabPanel>
          <TabPanel value="names">
            <Names project={project} onOpen={(action) => change({ view: undefined, action })} />
          </TabPanel>
        </Tabs>
      </Card>
    </>
  )
}
