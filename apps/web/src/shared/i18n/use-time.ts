import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export function useTime(timeZone: string) {
  const { locale } = useLocale()
  const write = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone, ...options })
    return (at: string) => formatter.format(new Date(at))
  }
  const date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" })
  return {
    day: write({ dateStyle: "medium" }),
    moment: write({ month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
    clock: write({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }),
    date: (day: string) => date.format(new Date(day)),
  }
}
