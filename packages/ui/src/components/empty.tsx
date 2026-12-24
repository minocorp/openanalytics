import { cn } from "cn"
import type { ReactNode } from "react"

export function Empty({
  title,
  children,
  action,
  className,
}: {
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn("flex flex-col items-center px-4 py-10 text-center text-balance", className)}
    >
      <div className="font-semibold">{title}</div>
      {children && <div className="max-w-sm text-ink-soft">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
