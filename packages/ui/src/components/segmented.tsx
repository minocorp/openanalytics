import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { cn } from "cn"

export function Segmented<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: {
  label: string
  options: Record<Value, string>
  value: Value
  onValueChange: (value: Value) => void
  className?: string
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={([next]) => next && onValueChange(next as Value)}
      className={cn("inline-flex h-control w-fit rounded-md bg-press p-0.5", className)}
    >
      {(Object.entries(options) as [Value, string][]).map(([key, text]) => (
        <Toggle
          key={key}
          value={key}
          className="rounded-sm px-3 font-medium text-ink-soft focus-pen hover:text-ink data-pressed:bg-paper data-pressed:text-ink data-pressed:shadow-sm"
        >
          {text}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
