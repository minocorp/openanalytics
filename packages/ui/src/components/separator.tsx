import { Separator as Base } from "@base-ui/react/separator"
import { cn } from "cn"

export function Separator({ className, ...props }: Base.Props) {
  return (
    <Base
      className={cn(
        "shrink-0 bg-rule data-[orientation=horizontal]:h-px data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className,
      )}
      {...props}
    />
  )
}
