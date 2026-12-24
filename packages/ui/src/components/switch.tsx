import { Switch as Base } from "@base-ui/react/switch"
import { cn } from "cn"

export function Switch({ className, ...props }: Base.Root.Props) {
  return (
    <Base.Root
      className={cn(
        "relative flex h-5 w-8 shrink-0 items-center rounded-full border border-rule-strong bg-paper p-px focus-pen after:absolute after:-inset-1.5 data-checked:border-pen data-checked:bg-pen data-disabled:opacity-50 pointer-coarse:after:-inset-3.5",
        className,
      )}
      {...props}
    >
      <Base.Thumb className="size-4 rounded-full bg-rule-strong transition-transform duration-100 data-checked:translate-x-3 data-checked:bg-paper" />
    </Base.Root>
  )
}
