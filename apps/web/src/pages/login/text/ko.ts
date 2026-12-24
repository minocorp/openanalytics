import type { en } from "./en"

export const ko: typeof en = {
  signIn: "로그인",
  signInBody: "이 서버에 만든 패스키를 쓰세요.",
  signInButton: "패스키로 로그인",
  signInFailed: "로그인하지 못했습니다. 다시 해 보거나 패스키가 있는 기기를 쓰세요.",
  createFirst: "첫 계정 만들기",
  create: "계정 만들기",
  createBody: "패스키로 로그인하므로 비밀번호가 없습니다.",
  createButton: "패스키 만들기",
  createFirstFailed:
    "계정을 만들지 못했습니다. 오래된 링크라면 서버를 다시 켜서 새 링크를 받으세요.",
  createFailed: "계정을 만들지 못했습니다. 오래된 링크라면 새 링크를 받으세요.",
  name: "이름",
  email: "이메일",
  emailBody: "계정을 구별하는 데만 씁니다. 메일은 보내지 않습니다.",
  needsLink: "아직 계정이 없는 서버입니다",
  needsLinkBody: "서버가 켜질 때 출력한 링크를 여세요.",
  insecure: "패스키는 https나 localhost에서만 쓸 수 있습니다.",
}
