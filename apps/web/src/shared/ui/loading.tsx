import { Skeleton } from "@openanalytics/ui/components/skeleton"

export function Loading() {
  return (
    <div className="grid gap-4 p-4">
      <Skeleton />
      <Skeleton className="w-3/4" />
      <Skeleton className="w-1/2" />
    </div>
  )
}
