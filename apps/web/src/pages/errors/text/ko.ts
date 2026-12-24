import type { en } from "./en"

export const ko: typeof en = {
  title: "에러",
  statuses: { open: "열림", resolved: "고침", ignored: "무시" },
  error: "에러",
  days: "날마다",
  times: "횟수",
  people: "사람",
  versions: "버전",
  lastSeen: "마지막",
  daily: (times) => `날마다 난 횟수, 모두 ${times}번`,
  returned: "다시 남",
  none: {
    open: "이 기간에는 열린 에러가 없습니다",
    resolved: "이 기간에는 고친 에러가 없습니다",
    ignored: "이 기간에는 무시한 에러가 없습니다",
  },
  top: (count, total) => `${total}개 중 가장 많은 사람이 겪은 ${count}개`,
}
