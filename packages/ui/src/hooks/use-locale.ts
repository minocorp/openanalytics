import { createContext, use } from "react"

export type Locale = "ko" | "en"
export type Format = "count" | "percent" | "duration"

export const LocaleContext = createContext<Locale>("en")

const ko = {
  asTable: "표로 보기",
  close: "닫기",
  copied: "복사했습니다",
  copy: "복사",
  firstDay: "처음 온 날",
  firstWeek: "처음 온 주",
  date: "날짜",
  dropped: "이탈",
  libraryFrames: (n: string) => `라이브러리 ${n}줄`,
  noComparison: "비교 없음",
  earlier: (n: string) => `이전 ${n}`,
  noResults: "맞는 것이 없습니다",
  ongoing: "진행 중",
  people: "사람",
  peopleCount: (n: string) => `${n}명`,
  points: "%p",
  search: "검색",
  removeFilter: (name: string) => `${name} 필터 지우기`,
  showAll: (n: string) => `${n}개 모두 보기`,
  showTop: (n: string, of: string) => `${of}개 중 위 ${n}개 보기`,
  top: (n: string, of: string) => `${of}개 중 위 ${n}개`,
  smallSample: "표본 적음",
  step: "단계",
  unmapped: "소스맵이 없어 압축된 위치를 보여줍니다.",
  daysLater: (n: string) => `${n}일 뒤`,
  weeksLater: (n: string) => `${n}주 뒤`,
  median: (time: string) => `중앙값 ${time}`,
  of: (n: string, all: string) => `${all}명 중 ${n}명`,
  use: (text: string) => `${text} 쓰기`,
  worse: "나머지보다 뚜렷하게 나쁨",
}

const en: typeof ko = {
  asTable: "View as table",
  close: "Close",
  copied: "Copied",
  copy: "Copy",
  firstDay: "First day",
  firstWeek: "First week",
  date: "Date",
  dropped: "Dropped",
  libraryFrames: (n) => (n === "1" ? "1 library frame" : `${n} library frames`),
  noComparison: "No comparison",
  earlier: (n) => `was ${n}`,
  noResults: "No matches",
  ongoing: "In progress",
  people: "People",
  peopleCount: (n) => (n === "1" ? "1 person" : `${n} people`),
  points: "pp",
  search: "Search",
  removeFilter: (name) => `Remove filter ${name}`,
  showAll: (n) => `Show all ${n}`,
  showTop: (n, of) => `Show the top ${n} of ${of}`,
  top: (n, of) => `Top ${n} of ${of}`,
  smallSample: "Small sample",
  step: "Step",
  unmapped: "No source map. Showing the minified location.",
  daysLater: (n) => `Day ${n}`,
  weeksLater: (n) => `Week ${n}`,
  median: (time) => `median ${time}`,
  of: (n, all) => `${n} of ${all} people`,
  use: (text) => `Use ${text}`,
  worse: "clearly worse than the rest",
}

const text = { ko, en }

const COMPACT = 1_000_000

export function useLocale() {
  const locale = use(LocaleContext)
  const t = text[locale]
  const number = (n: number, options?: Intl.NumberFormatOptions) =>
    n.toLocaleString(locale, options).replace("-", "−")

  function format(value: number | null, as: Format = "count") {
    if (value === null) return "–"
    if (as === "percent") return number(value, { style: "percent", maximumFractionDigits: 1 })
    if (as === "duration") {
      const seconds = Math.round(value)
      const hours = Math.floor(seconds / 3600)
      const minutes = Math.floor(seconds / 60) % 60
      if (hours)
        return new Intl.DurationFormat(locale, { style: "narrow" }).format({ hours, minutes })
      return new Intl.DurationFormat(locale, {
        style: "narrow",
        secondsDisplay: "always",
      }).format({ minutes, seconds: seconds % 60 })
    }
    return number(value, value >= COMPACT ? { notation: "compact", maximumFractionDigits: 1 } : {})
  }

  function change(value: number | null, before: number | null, as: Format) {
    if (value === null || before === null) return null
    const signed = { signDisplay: "exceptZero", maximumFractionDigits: 1 } as const
    if (as === "percent") return number((value - before) * 100, signed) + t.points
    if (before === 0) return null
    return number(value / before - 1, { ...signed, style: "percent" })
  }

  return { locale, t, format, change }
}
