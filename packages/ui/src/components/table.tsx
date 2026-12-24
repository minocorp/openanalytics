import { cn } from "cn"
import type { ComponentProps } from "react"

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto focus-pen -outline-offset-2" tabIndex={0}>
      <table className={cn("w-full border-collapse", className)} {...props} />
    </div>
  )
}

export function Row({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr className={cn("border-b last:border-b-0 in-[thead]:last:border-b", className)} {...props} />
  )
}

export function Heading({
  number = false,
  className,
  ...props
}: ComponentProps<"th"> & { number?: boolean }) {
  return (
    <th
      className={cn(
        "h-9 px-4 text-left font-normal whitespace-nowrap text-ink-soft",
        number && "text-right",
        className,
      )}
      {...props}
    />
  )
}

export function Cell({
  number = false,
  className,
  ...props
}: ComponentProps<"td"> & { number?: boolean }) {
  return (
    <td
      className={cn("px-4 py-2", number && "text-right whitespace-nowrap", className)}
      {...props}
    />
  )
}
