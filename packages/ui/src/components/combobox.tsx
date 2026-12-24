import { Combobox as Base } from "@base-ui/react/combobox"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { useState } from "react"

import { useLocale } from "@openanalytics/ui/hooks/use-locale"
import { item, list, picker, popup } from "@openanalytics/ui/lib/styles"

export function Combobox({
  label,
  options,
  value,
  onValueChange,
  placeholder,
  code = false,
  free = false,
  onSearch,
  disabled,
  className,
}: {
  label?: string
  options: string[]
  value: string | null
  onValueChange: (value: string) => void
  placeholder: string
  code?: boolean
  free?: boolean
  onSearch?: (text: string) => void
  disabled?: boolean
  className?: string
}) {
  const { t } = useLocale()
  const [typed, setTyped] = useState("")
  const own = typed.trim()
  const isNew = free && own !== "" && !options.includes(own)
  const face = code && "font-mono"
  return (
    <Base.Root
      items={isNew ? [...options, own] : options}
      onInputValueChange={(text) => {
        setTyped(text)
        onSearch?.(text)
      }}
      value={value}
      onValueChange={(next) => next !== null && onValueChange(next)}
      disabled={disabled}
    >
      <Base.Trigger
        aria-label={label && (value ? `${label}: ${value}` : label)}
        className={cn(picker, "w-fit", className)}
      >
        <span className={cn("flex-1 truncate", value ? face : "text-ink-soft")}>
          {value ?? placeholder}
        </span>
        <ChevronDownIcon />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner sideOffset={4} align="start" className="z-50">
          <Base.Popup
            aria-label={label ?? placeholder}
            className={cn(popup, "flex w-64 min-w-(--anchor-width) flex-col overflow-hidden")}
          >
            <Base.Input
              placeholder={t.search}
              aria-label={t.search}
              className={cn(
                "h-9 shrink-0 border-b bg-transparent px-3 outline-none placeholder:text-ink-soft pointer-coarse:h-control pointer-coarse:text-base",
                face,
              )}
            />
            <Base.Empty className="p-3 text-ink-soft empty:hidden">{t.noResults}</Base.Empty>
            <Base.List className={cn(list, "max-h-64 overflow-y-auto empty:hidden")}>
              {(option: string) => (
                <Base.Item key={option} value={option} className={cn(item, face)}>
                  <span className="flex-1 truncate">
                    {isNew && option === own ? t.use(option) : option}
                  </span>
                  <Base.ItemIndicator className="text-pen">
                    <CheckIcon />
                  </Base.ItemIndicator>
                </Base.Item>
              )}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}
