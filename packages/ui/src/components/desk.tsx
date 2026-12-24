import { cn } from "cn"
import type { ComponentProps, ReactNode } from "react"

export function Desk({
  sidebar,
  className,
  children,
}: {
  sidebar: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("flex min-h-dvh flex-col bg-desk md:flex-row", className)}>
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">{children}</div>
    </div>
  )
}

export function Sidebar({
  logo,
  top,
  className,
  children,
}: {
  logo: ReactNode
  top?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <header
      className={cn("flex flex-col md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0", className)}
    >
      <div className="flex items-center justify-between gap-3 px-3 pt-2 md:flex-col md:items-stretch md:gap-4 md:pt-5">
        <div className="md:px-1.5">{logo}</div>
        {top}
      </div>
      {children}
    </header>
  )
}

export function Paper({
  bar,
  className,
  children,
  ...props
}: ComponentProps<"main"> & {
  bar?: ReactNode
}) {
  return (
    <div className="flex-1 border-t bg-paper md:rounded-lg md:border">
      {bar}
      <main className={cn("mx-auto max-w-330 p-4 md:p-6", className)} {...props}>
        {children}
      </main>
    </div>
  )
}
