import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Empty } from "@openanalytics/ui/components/empty"

const texts = {
  en: { title: "Couldn't load this", body: "The server did not answer.", retry: "Try again" },
  ko: { title: "불러오지 못했습니다", body: "서버가 답하지 않았습니다.", retry: "다시 시도" },
}

export function Failed({ onRetry }: { onRetry: () => void }) {
  const t = useText(texts)
  return (
    <Empty title={t.title} action={<Button onClick={onRetry}>{t.retry}</Button>}>
      {t.body}
    </Empty>
  )
}
