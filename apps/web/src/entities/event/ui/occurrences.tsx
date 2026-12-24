import { Link } from "@tanstack/react-router"

import type { Occurrence } from "@/shared/api"
import { useTime } from "@/shared/i18n"
import { Timeline, type TimelineItem } from "@openanalytics/ui/components/timeline"

import { summary, toPairs } from "../model/summary"

export function Occurrences({
  project,
  timeZone,
  events,
}: {
  project: string
  timeZone: string
  events: Occurrence[]
}) {
  const { clock } = useTime(timeZone)
  const toItem = (event: Occurrence): TimelineItem => {
    const time = clock(event.at)
    if (event.name === "page_view") return { time, kind: "page", name: event.path }
    if (event.name === "error")
      return {
        time,
        kind: "error",
        name: event.error ? (
          <Link
            to="/p/$project/errors/$issue"
            params={{ project, issue: String(event.error) }}
            className="rounded-sm underline underline-offset-4 focus-pen"
          >
            {String(event.properties.type)}
          </Link>
        ) : (
          String(event.properties.type)
        ),
        detail: summary(event),
      }
    return {
      time,
      kind: "event",
      name: event.name,
      detail: summary(event),
      properties: toPairs(event.properties),
    }
  }
  return <Timeline items={events.map(toItem)} />
}
