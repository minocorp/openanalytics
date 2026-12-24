import type { en } from "./en"

export const ko: typeof en = {
  anyPage: "아무 페이지",
  search: "페이지나 이벤트",
  add: "추가",
  remove: (name) => `${name} 지우기`,
  hint: "/blog/*처럼 적으면 그 아래 모든 페이지, click?text=구매처럼 적으면 속성이 맞는 것만 고릅니다.",
}
