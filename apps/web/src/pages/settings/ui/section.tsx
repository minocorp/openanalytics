import type { ReactNode } from "react"

import { Card } from "@openanalytics/ui/components/card"

export function Section({
  title,
  about,
  action,
  children,
}: {
  title: string
  about: string
  action: ReactNode
  children: ReactNode
}) {
  return (
    <Card title={title} action={action}>
      <p className="border-b px-4 py-3 text-ink-soft">{about}</p>
      {children}
    </Card>
  )
}
