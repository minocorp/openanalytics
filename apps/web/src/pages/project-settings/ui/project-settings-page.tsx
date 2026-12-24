import { DownloadIcon } from "lucide-react"

import { Install } from "@/features/install"
import { type Project, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { PageHeader } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Card } from "@openanalytics/ui/components/card"
import { Facts } from "@openanalytics/ui/components/facts"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { Alerts } from "./alerts"
import { DeleteProject } from "./delete-project"
import { ProjectForm } from "./project-form"

export function ProjectSettingsPage({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { canWrite } = useMe()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.title}>
        <code className="font-mono text-ink-soft">{project.id}</code>
      </PageHeader>
      <div className="grid gap-6">
        <Card title={t.install} padded>
          <Install project={project} />
        </Card>
        <Card title={t.project} padded>
          {canWrite ? (
            <ProjectForm project={project} />
          ) : (
            <Facts
              items={[
                [t.name, project.name],
                [t.timeZone, project.timeZone],
                [t.domains, project.domains.join(", ") || t.anywhere],
                [t.ignored, project.ignored.join(", ") || t.nothing],
                [t.keep, project.keepDays ? t.keepings[project.keepDays] : t.forever],
              ]}
            />
          )}
        </Card>
        {canWrite && (
          <Card title={t.alerts} padded>
            <Alerts project={project} />
          </Card>
        )}
        <Card title={t.data}>
          <ul className="divide-y">
            <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
              {t.export}
              <Button
                nativeButton={false}
                render={<a href={`/api/projects/${project.id}/events.csv`} download />}
              >
                <DownloadIcon />
                {t.download}
              </Button>
            </li>
            {canWrite && (
              <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
                {t.deleteAbout}
                <DeleteProject project={project} />
              </li>
            )}
          </ul>
        </Card>
      </div>
    </div>
  )
}
