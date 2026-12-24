import { SunMoonIcon } from "lucide-react"

import { usePreferences, useText } from "@/shared/i18n"
import { Field } from "@openanalytics/ui/components/field"
import { NavItem } from "@openanalytics/ui/components/nav"
import { Popover } from "@openanalytics/ui/components/popover"
import { Select } from "@openanalytics/ui/components/select"

import { en } from "./text/en"
import { ko } from "./text/ko"

export function DisplaySettings() {
  const t = useText({ en, ko })
  const { locale, theme, set } = usePreferences()
  return (
    <Popover
      label={t.display}
      className="grid gap-3"
      trigger={
        <NavItem render={<button type="button" />}>
          <SunMoonIcon />
          {t.display}
        </NavItem>
      }
    >
      <Field label={t.language}>
        <Select
          className="w-full"
          options={{ en: "English", ko: "한국어" }}
          value={locale}
          onValueChange={(next) => set({ locale: next })}
        />
      </Field>
      <Field label={t.theme}>
        <Select
          className="w-full"
          options={t.themes}
          value={theme}
          onValueChange={(next) => set({ theme: next })}
        />
      </Field>
    </Popover>
  )
}
