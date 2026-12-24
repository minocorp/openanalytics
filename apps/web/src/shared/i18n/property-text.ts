import type { Property } from "@openanalytics/contract"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

const texts = {
  en: {
    direct: "Direct",
    unknown: "Unknown",
    names: {
      page: "Page",
      entry_page: "Entry page",
      exit_page: "Exit page",
      source: "Source",
      campaign: "Campaign",
      country: "Country",
      browser: "Browser",
      os: "OS",
      device: "Device",
      version: "Version",
    },
  },
  ko: {
    direct: "직접 방문",
    unknown: "알 수 없음",
    names: {
      page: "페이지",
      entry_page: "들어온 페이지",
      exit_page: "나간 페이지",
      source: "유입",
      campaign: "캠페인",
      country: "국가",
      browser: "브라우저",
      os: "OS",
      device: "기기",
      version: "버전",
    },
  },
} satisfies Record<string, { names: Record<Property, string> } & Record<string, unknown>>

export function usePropertyText() {
  const { locale } = useLocale()
  const t = texts[locale]
  const countries = new Intl.DisplayNames(locale, { type: "region", fallback: "code" })
  return {
    names: t.names,
    value(property: Property, value: string) {
      if (!value) return property === "source" ? t.direct : t.unknown
      if (property === "country" && /^[A-Z]{2}$/.test(value)) return countries.of(value) ?? value
      return value
    },
  }
}
