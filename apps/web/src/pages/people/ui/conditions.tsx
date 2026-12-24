import { PlusIcon, XIcon } from "lucide-react"
import { type FormEvent, useState } from "react"

import { ActionList } from "@/entities/event"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Card } from "@openanalytics/ui/components/card"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"
import { Popover } from "@openanalytics/ui/components/popover"
import { Select } from "@openanalytics/ui/components/select"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { useSelection } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"

const ANY = "any"
const WITHIN = 14

export function Conditions({ project }: { project: string }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { chosen, change } = useSelection()
  const { did = [], stopped, within = WITHIN, away, properties = {} } = chosen
  const daysOf = (days: number[], current: number | undefined, write: (count: string) => string) =>
    Object.fromEntries(
      [...new Set([...days, ...(current ? [current] : [])])]
        .sort((a, b) => a - b)
        .map((count) => [String(count), write(format(count))]),
    )
  return (
    <Card padded className="mb-4">
      <div className="grid gap-4">
        <section className="grid gap-1">
          <h2 className="font-medium">{t.did}</h2>
          <ActionList
            project={project}
            label={(position) => (position === 1 ? t.didFirst : t.didNext)}
            actions={did}
            least={1}
            most={8}
            onChange={(next) =>
              change({
                did: next.length ? next : undefined,
                ...(next.length < 2 && { stopped: undefined, within: undefined }),
              })
            }
          />
        </section>
        <div className="flex flex-wrap items-end gap-4">
          {did.length > 1 && (
            <>
              <Field label={t.finished}>
                <Select
                  options={t.finish}
                  value={stopped ? "stopped" : "all"}
                  onValueChange={(next) => change({ stopped: next === "stopped" || undefined })}
                />
              </Field>
              <Field label={t.within}>
                <Select
                  options={daysOf([1, 7, 14, 30, 90], within, t.days)}
                  value={String(within)}
                  onValueChange={(next) => change({ within: Number(next) })}
                />
              </Field>
            </>
          )}
          <Field label={t.away}>
            <Select
              options={{ [ANY]: t.awayAny, ...daysOf([7, 14, 30], away, t.awayFor) }}
              value={away ? String(away) : ANY}
              onValueChange={(next) => change({ away: next === ANY ? undefined : Number(next) })}
            />
          </Field>
          <div className="grid gap-1">
            <h3 className="font-medium">{t.property}</h3>
            <ul className="flex flex-wrap items-center gap-2">
              {Object.entries(properties).map(([name, value]) => (
                <li
                  key={name}
                  className="flex h-control max-w-full items-center gap-1 rounded-md bg-pen-wash pr-1 pl-3"
                >
                  <code className="truncate font-mono">
                    {name}={value}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon
                    aria-label={t.remove(name)}
                    onClick={() => {
                      const { [name]: _, ...rest } = properties
                      return change({
                        properties: Object.keys(rest).length ? rest : undefined,
                      })
                    }}
                  >
                    <XIcon />
                  </Button>
                </li>
              ))}
              <li>
                <AddProperty
                  onAdd={(name, value) => change({ properties: { ...properties, [name]: value } })}
                />
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Card>
  )
}

function AddProperty({ onAdd }: { onAdd: (name: string, value: string) => void }) {
  const t = useText({ en, ko })
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [value, setValue] = useState("")
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onAdd(name.trim(), value.trim())
    setOpen(false)
    setName("")
    setValue("")
  }
  return (
    <Popover
      label={t.addProperty}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button icon aria-label={t.addProperty}>
          <PlusIcon />
        </Button>
      }
    >
      <form onSubmit={submit} className="grid gap-3">
        <Field label={t.propertyName} description={t.propertyAbout}>
          <Input
            value={name}
            onValueChange={setName}
            placeholder={t.chooseName}
            required
            maxLength={200}
            autoCapitalize="none"
          />
        </Field>
        <Field label={t.propertyValue}>
          <Input
            value={value}
            onValueChange={setValue}
            placeholder={t.chooseValue}
            required
            maxLength={2000}
            autoCapitalize="none"
          />
        </Field>
        <Button type="submit" variant="primary" className="justify-self-end">
          {t.add}
        </Button>
      </form>
    </Popover>
  )
}
