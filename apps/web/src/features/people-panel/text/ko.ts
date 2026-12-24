import type { en } from "./en"

export const ko: typeof en = {
  title: (count) => `${count}명`,
  showing: (count) => `가장 최근에 온 ${count}명입니다`,
  seeAll: "사람 화면에서 보기",
  sessions: (count) => `세션 ${count}번`,
  empty: "조건에 맞는 사람이 없습니다",
  emptyBody: "필터를 지우거나 기간을 늘려 보세요.",
}
