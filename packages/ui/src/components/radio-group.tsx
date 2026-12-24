import { Radio } from "@base-ui/react/radio"
import { RadioGroup as Base } from "@base-ui/react/radio-group"
import { cn } from "cn"
import type { ReactNode } from "react"

export function RadioGroup<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: {
  label: string
  options: { value: Value; label: string; description?: ReactNode }[]
  value: Value
  onValueChange: (value: Value) => void
  className?: string
}) {
  return (
    <Base
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(next as Value)}
      className={cn("divide-y rounded-lg border bg-paper", className)}
    >
      {options.map((option) => (
        <label key={option.value} className="flex cursor-pointer gap-2.5 px-3 py-2.5 hover:bg-wash">
          <Radio.Root
            value={option.value}
            className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-rule-strong bg-paper focus-pen data-checked:border-pen"
          >
            <Radio.Indicator className="size-2 rounded-full bg-pen" />
          </Radio.Root>
          <span>
            <span className="block font-medium">{option.label}</span>
            <span className="text-ink-soft">{option.description}</span>
          </span>
        </label>
      ))}
    </Base>
  )
}
