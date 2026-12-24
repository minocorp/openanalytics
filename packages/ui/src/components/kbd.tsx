import { cn } from "cn"
import type { ComponentProps } from "react"

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-b-2 px-1 font-mono text-xs text-ink-soft",
        className,
      )}
      {...props}
    />
  )
}
