import { CheckIcon, CopyIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@openanalytics/ui/components/button"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const { t } = useLocale()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
  }
  const mark = copied ? <CheckIcon /> : <CopyIcon />
  if (!label)
    return (
      <Button variant="ghost" size="sm" icon aria-label={copied ? t.copied : t.copy} onClick={copy}>
        {mark}
      </Button>
    )
  return (
    <Button onClick={copy}>
      {mark}
      {copied ? t.copied : label}
    </Button>
  )
}

export function CopyField({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-1 rounded-md border bg-desk py-0.5 pr-0.5 pl-2">
      <code className="min-w-0 flex-1 self-center py-0.5 font-mono wrap-anywhere whitespace-pre-wrap">
        {text}
      </code>
      <CopyButton text={text} />
    </div>
  )
}
