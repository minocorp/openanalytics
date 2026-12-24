import { type Split, splits } from "@/shared/api"
import { usePropertyText, useText } from "@/shared/i18n"
import { Field } from "@openanalytics/ui/components/field"
import { Select } from "@openanalytics/ui/components/select"

import { en } from "../text/en"
import { ko } from "../text/ko"

const NONE = "none"

export function SplitField({
  value,
  onChange,
}: {
  value: Split | undefined
  onChange: (by: Split | undefined) => void
}) {
  const t = useText({ en, ko })
  const { names } = usePropertyText()
  const options = Object.fromEntries([
    [NONE, t.noSplit],
    ...splits.map((split) => [split, names[split]]),
  ]) as Record<Split | typeof NONE, string>
  return (
    <Field label={t.split}>
      <Select
        options={options}
        value={value ?? NONE}
        onValueChange={(next) => onChange(next === NONE ? undefined : next)}
      />
    </Field>
  )
}
