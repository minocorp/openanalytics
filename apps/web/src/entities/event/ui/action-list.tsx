import { PlusIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"

import { useActionText } from "../model/action-text"
import { en } from "../text/en"
import { ko } from "../text/ko"
import { ActionPicker } from "./action-picker"

export function ActionList({
  project,
  label,
  actions,
  onChange,
  least,
  most,
}: {
  project: string
  label: (position: number) => string
  actions: string[]
  onChange: (actions: string[]) => void
  least: number
  most: number
}) {
  const t = useText({ en, ko })
  const text = useActionText()
  const [isAdding, setAdding] = useState(false)
  const blank = Math.max(least - actions.length, isAdding ? 1 : 0)
  const slots = [...actions, ...Array.from({ length: blank }, () => null)]
  return (
    <div className="grid gap-2">
      <ol className="flex flex-wrap items-center gap-2">
        {slots.map((action, i) => (
          <li key={i} className="flex max-w-full items-center">
            <ActionPicker
              project={project}
              label={label(i + 1)}
              placeholder={label(i + 1)}
              value={action}
              onValueChange={(next) => {
                onChange(actions.toSpliced(i, 1, next))
                setAdding(false)
              }}
            />
            {slots.length > least && (
              <Button
                variant="ghost"
                size="sm"
                icon
                aria-label={t.remove(action ? text.write(action) : label(i + 1))}
                onClick={() => {
                  onChange(actions.toSpliced(i, 1))
                  setAdding(false)
                }}
              >
                <XIcon />
              </Button>
            )}
          </li>
        ))}
        {!blank && slots.length < most && (
          <li>
            <Button variant="ghost" onClick={() => setAdding(true)}>
              <PlusIcon />
              {t.add}
            </Button>
          </li>
        )}
      </ol>
      <p className="text-xs text-ink-soft">{t.hint}</p>
    </div>
  )
}
