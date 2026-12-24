import type { en } from "./en"

export const ko: typeof en = {
  how: "모든 페이지의 head에 넣으세요.",
  waiting: "첫 이벤트를 기다리고 있습니다",
  receiving: "이벤트가 들어오고 있습니다",
  last: (path, when) => `마지막은 ${when} ${path}에서 왔습니다.`,
  development: "마지막은 개발용 주소에서 왔습니다. 숫자에는 실제 사이트의 방문만 들어갑니다.",
  bot: "마지막은 봇이 보냈습니다. 숫자에는 사람의 방문만 들어갑니다.",
}
