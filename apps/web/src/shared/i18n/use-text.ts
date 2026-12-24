import { type Locale, useLocale } from "@openanalytics/ui/hooks/use-locale"

export function useText<Text>(texts: Record<Locale, Text>): Text {
  return texts[useLocale().locale]
}
