import type { en } from "./en"

export const ko: typeof en = {
  back: "모든 사람",
  firstSeen: "첫 방문",
  lastSeen: "마지막 방문",
  sessions: "세션",
  errors: "에러",
  source: "첫 유입",
  place: "국가와 환경",
  properties: "속성",
  delete: "지우기",
  deleteTitle: "이 사람을 지울까요?",
  deleteBody: "방문, 이벤트, 에러를 모두 지우며 되돌릴 수 없습니다. 지난 날의 숫자도 줄어듭니다.",
  earlier: "이전 세션 보기",
  nothing: "방문 말고는 남은 기록이 없습니다",
  cut: (count) => `이 세션의 처음 ${count}개입니다`,
  from: (source) => `유입: ${source}`,
}
