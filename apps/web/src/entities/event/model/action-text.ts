import { useText } from "@/shared/i18n"

import { en } from "../text/en"
import { ko } from "../text/ko"

export const ANY_PAGE = "/*"

export function useActionText() {
  const { anyPage } = useText({ en, ko })
  return {
    write: (action: string) => (action === ANY_PAGE ? anyPage : action),
    read: (text: string) => (text === anyPage ? ANY_PAGE : text),
  }
}
