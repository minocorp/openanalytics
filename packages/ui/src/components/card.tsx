import { cn } from "cn"
import type { ReactNode } from "react"

export function Card({
  title,
  action,
  padded = false,
  className,
  children,
}: {
  title?: ReactNode
  action?: ReactNode
  padded?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn("min-w-0 overflow-hidden rounded-lg border bg-paper", className)}>
      {title && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b py-1.5 pr-2 pl-4">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {padded ? <div className="p-4">{children}</div> : children}
    </section>
  )
}
