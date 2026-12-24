import { cn } from "cn"
import type { ComponentProps } from "react"

const tones = {
  neutral: "bg-press text-ink",
  bad: "bg-bad-wash text-bad",
  good: "bg-good-wash text-good",
  caution: "bg-caution-wash text-caution",
}

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit items-center rounded-sm px-1.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}
