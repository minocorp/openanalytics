import type { ReactNode } from "react"

import type { Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { PageHeader } from "@/shared/ui"

import type { Kind } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { Funnel } from "./funnel"
import { Paths } from "./paths"
import { Retention } from "./retention"
import { Speed } from "./speed"
import { Trend } from "./trend"

const answers: Record<Kind, (props: { project: Project }) => ReactNode> = {
  trend: Trend,
  funnel: Funnel,
  retention: Retention,
  paths: Paths,
  speed: Speed,
}

export function ExplorePage({ project, kind }: { project: Project; kind: Kind }) {
  const t = useText({ en, ko })
  const Answer = answers[kind]
  return (
    <>
      <PageHeader title={t.titles[kind]} />
      <div className="grid gap-4">
        <Answer project={project} />
      </div>
    </>
  )
}
