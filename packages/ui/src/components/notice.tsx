import { cn } from "cn"
import type { ReactNode } from "react"

const tones = {
  neutral: "border-edge bg-paper",
  bad: "border-transparent bg-bad-wash",
  caution: "border-transparent bg-caution-wash",
}

export function Notice({
  tone = "neutral",
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof tones
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-4 py-3",
        tones[tone],
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-60">
        <div className="font-semibold">{title}</div>
        {children}
      </div>
      {action}
    </div>
  )
}
