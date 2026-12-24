import { useState } from "react"

import { useText } from "@/shared/i18n"
import { Combobox } from "@openanalytics/ui/components/combobox"

import { useActionText } from "../model/action-text"
import { useActions } from "../model/use-actions"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function ActionPicker({
  project,
  label,
  placeholder,
  value,
  onValueChange,
  className = "w-56 max-w-full",
}: {
  project: string
  label?: string
  placeholder?: string
  value: string | null
  onValueChange: (action: string) => void
  className?: string
}) {
  const t = useText({ en, ko })
  const text = useActionText()
  const { actions, events } = useActions(project)
  const [typed, setTyped] = useState("")
  const matching = events.find(({ name }) => typed.startsWith(`${name}?`))
  const details =
    matching?.properties.map(
      (property) => `${matching.name}?${property.name}=${property.example}`,
    ) ?? []
  return (
    <Combobox
      code
      free
      label={label}
      placeholder={placeholder ?? t.search}
      options={[...details, ...actions].map(text.write)}
      value={value && text.write(value)}
      onValueChange={(next) => onValueChange(text.read(next))}
      onSearch={setTyped}
      className={className}
    />
  )
}
