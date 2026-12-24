import type { ReactNode } from "react"

import { useText } from "@/shared/i18n"
import { Empty } from "@openanalytics/ui/components/empty"

const texts = {
  en: { title: "There is nothing here", body: "The address is wrong, or it was deleted." },
  ko: { title: "여기에는 아무것도 없습니다", body: "주소가 틀렸거나 지워졌습니다." },
}

export function NotFound({ action }: { action?: ReactNode }) {
  const t = useText(texts)
  return (
    <Empty title={<h1>{t.title}</h1>} action={action}>
      {t.body}
    </Empty>
  )
}
