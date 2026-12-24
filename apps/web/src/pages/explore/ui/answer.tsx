import type { UseQueryResult } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { useText } from "@/shared/i18n"
import { Failed, Loading } from "@/shared/ui"
import { Card } from "@openanalytics/ui/components/card"
import { Empty } from "@openanalytics/ui/components/empty"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function Answer<Data>({
  query: { data, isError, isPlaceholderData, refetch },
  isEmpty,
  children,
}: {
  query: UseQueryResult<Data>
  isEmpty: (data: Data) => boolean
  children: (data: Data) => ReactNode
}) {
  const t = useText({ en, ko })
  if (data && !isEmpty(data))
    return (
      <div
        className={`grid gap-4 ${isPlaceholderData ? "opacity-50" : ""}`}
        aria-busy={isPlaceholderData}
      >
        {children(data)}
      </div>
    )
  return (
    <Card>
      {data ? (
        <Empty title={t.nothing}>{t.nothingBody}</Empty>
      ) : isError ? (
        <Failed onRetry={refetch} />
      ) : (
        <Loading />
      )}
    </Card>
  )
}

export function Notes({ children }: { children: ReactNode }) {
  return <p className="text-xs text-ink-soft">{children}</p>
}
