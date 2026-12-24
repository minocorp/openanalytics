import { Tabs as Base } from "@base-ui/react/tabs"
import { cn } from "cn"
import type { ReactNode } from "react"

export function Tabs({ className, ...props }: Base.Root.Props) {
  return <Base.Root className={cn("min-w-0", className)} {...props} />
}

export function TabList({
  end,
  className,
  children,
  ...props
}: Base.List.Props & { end?: ReactNode }) {
  return (
    <div className={cn("flex items-center gap-4 border-b px-4", className)}>
      <Base.List className="flex min-w-0 gap-4 overflow-x-auto" {...props}>
        {children}
      </Base.List>
      {end && <div className="ml-auto text-ink-soft">{end}</div>}
    </div>
  )
}

export function Tab({ className, ...props }: Base.Tab.Props) {
  return (
    <Base.Tab
      className={cn(
        "h-11 shrink-0 border-b-2 border-transparent font-medium whitespace-nowrap text-ink-soft focus-pen -outline-offset-2 hover:text-ink data-active:border-pen data-active:text-ink data-disabled:opacity-50 pointer-coarse:h-control",
        className,
      )}
      {...props}
    />
  )
}

export function TabPanel({ className, ...props }: Base.Panel.Props) {
  return <Base.Panel className={cn("focus-pen -outline-offset-2", className)} {...props} />
}
