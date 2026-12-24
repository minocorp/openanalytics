import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "cn"
import { type ComponentProps, useId } from "react"

export function Nav({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      className={cn(
        "relative flex gap-0.5 overflow-x-auto p-2 md:min-h-0 md:flex-1 md:flex-col md:gap-5 md:overflow-x-visible md:overflow-y-auto md:p-3",
        className,
      )}
      {...props}
    />
  )
}

export function NavGroup({
  label,
  end,
  className,
  children,
  ...props
}: ComponentProps<"div"> & {
  label?: string
  end?: boolean
}) {
  const id = useId()
  return (
    <div
      {...(label && { role: "group", "aria-labelledby": id })}
      className={cn("flex shrink-0 gap-0.5 md:flex-col", end && "md:mt-auto", className)}
      {...props}
    >
      {label && (
        <span id={id} className="px-2 pb-1 text-xs text-ink-soft max-md:sr-only">
          {label}
        </span>
      )}
      {children}
    </div>
  )
}

export function NavItem({
  current = false,
  render,
  ...props
}: useRender.ComponentProps<"a"> & { current?: boolean }) {
  return useRender({
    defaultTagName: "a",
    render,
    props: mergeProps<"a">(
      {
        ...(current && { "aria-current": "page" }),
        className:
          "focus-pen flex h-control shrink-0 items-center gap-2.5 rounded-md px-2 font-medium -outline-offset-2 text-ink-soft hover:bg-wash hover:text-ink aria-[current]:bg-press aria-[current]:text-ink data-popup-open:bg-wash data-popup-open:text-ink [&_svg]:size-4 [&_svg]:shrink-0",
      },
      props,
    ),
  })
}
