import { Field as Base } from "@base-ui/react/field"
import { cn } from "cn"
import type { ReactNode } from "react"

export function Field({
  label,
  description,
  error,
  inline = false,
  disabled,
  className,
  children,
}: {
  label: string
  description?: ReactNode
  error?: string
  inline?: boolean
  disabled?: boolean
  className?: string
  children: ReactNode
}) {
  const text = "text-xs text-ink-soft"
  return (
    <Base.Root
      invalid={!!error}
      disabled={disabled}
      className={cn(
        "grid gap-x-2 gap-y-1",
        inline && "grid-cols-[auto_1fr] items-center *:not-first:col-start-2",
        className,
      )}
    >
      {inline && children}
      <Base.Label className="w-fit font-medium data-disabled:opacity-50">{label}</Base.Label>
      {!inline && children}
      {error && (
        <Base.Error match className="text-xs text-bad">
          {error}
        </Base.Error>
      )}
      {description && <Base.Description className={text}>{description}</Base.Description>}
    </Base.Root>
  )
}
