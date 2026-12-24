import { Select as Base } from "@base-ui/react/select"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import type { ReactNode } from "react"

import { item, list, picker, popup } from "@openanalytics/ui/lib/styles"

export function Select<Value extends string>({
  label,
  icon,
  options,
  value,
  onValueChange,
  placeholder,
  disabled,
  className,
}: {
  label?: string
  icon?: ReactNode
  options: Record<Value, string>
  value: Value | null
  onValueChange: (value: Value) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <Base.Root
      items={options}
      value={value}
      onValueChange={(next) => next !== null && onValueChange(next)}
      disabled={disabled}
    >
      <Base.Trigger aria-label={label} className={cn(picker, "w-fit", className)}>
        {icon}
        <Base.Value
          placeholder={placeholder}
          className="flex-1 truncate data-placeholder:text-ink-soft"
        />
        <ChevronDownIcon />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner sideOffset={4} align="start" alignItemWithTrigger={false} className="z-50">
          <Base.Popup className={cn(popup, list, "min-w-(--anchor-width)")}>
            {(Object.entries(options) as [Value, string][]).map(([key, text]) => (
              <Base.Item key={key} value={key} className={item}>
                <Base.ItemText className="flex-1">{text}</Base.ItemText>
                <Base.ItemIndicator className="text-pen">
                  <CheckIcon />
                </Base.ItemIndicator>
              </Base.Item>
            ))}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}
