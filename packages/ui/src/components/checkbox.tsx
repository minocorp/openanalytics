import { Checkbox as Base } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { CheckIcon, MinusIcon } from "lucide-react"

export function Checkbox({ className, ...props }: Base.Root.Props) {
  return (
    <Base.Root
      className={cn(
        "relative grid size-4 shrink-0 place-items-center rounded-sm border border-rule-strong bg-paper text-paper focus-pen after:absolute after:-inset-1.5 data-checked:border-pen data-checked:bg-pen data-disabled:opacity-50 data-indeterminate:border-pen data-indeterminate:bg-pen data-invalid:border-bad pointer-coarse:after:-inset-3.5",
        className,
      )}
      {...props}
    >
      <Base.Indicator className="[&_svg]:size-3 [&_svg]:stroke-3">
        {props.indeterminate ? <MinusIcon /> : <CheckIcon />}
      </Base.Indicator>
    </Base.Root>
  )
}
