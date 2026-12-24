import { Menu as Base } from "@base-ui/react/menu"
import { cn } from "cn"
import type { ReactElement, ReactNode } from "react"

import { item, list, popup } from "@openanalytics/ui/lib/styles"

export function Menu({
  trigger,
  align = "end",
  children,
}: {
  trigger: ReactElement
  align?: "start" | "end"
  children: ReactNode
}) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner sideOffset={4} align={align} className="z-50">
          <Base.Popup className={cn(popup, list, "min-w-40")}>{children}</Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}

export function MenuItem({
  danger = false,
  className,
  ...props
}: Base.Item.Props & { danger?: boolean }) {
  return (
    <Base.Item
      className={cn(item, danger && "text-bad data-highlighted:bg-bad-wash", className)}
      {...props}
    />
  )
}

export function MenuSeparator() {
  return <Base.Separator className="-mx-1 my-1 h-px bg-rule" />
}
