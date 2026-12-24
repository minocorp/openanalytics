import { useText } from "@/shared/i18n"
import { Combobox } from "@openanalytics/ui/components/combobox"
import { Field } from "@openanalytics/ui/components/field"

const zones = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")]
const texts = {
  en: { label: "Time zone", about: "Days start at its midnight." },
  ko: { label: "시간대", about: "하루는 이 시간대의 자정에 시작합니다." },
}

export function TimeZoneField({
  value,
  onValueChange,
}: {
  value: string
  onValueChange: (zone: string) => void
}) {
  const t = useText(texts)
  return (
    <Field label={t.label} description={t.about}>
      <Combobox
        label={t.label}
        options={zones}
        value={value}
        onValueChange={onValueChange}
        placeholder={t.label}
        className="w-full"
      />
    </Field>
  )
}
