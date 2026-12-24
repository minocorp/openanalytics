import { cn } from "cn"

import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export type Frame = {
  function: string
  location: string
  library?: boolean
  code?: { from: number; line: number; lines: string[] }
}

export function StackTrace({
  frames,
  mapped = true,
  className,
}: {
  frames: Frame[]
  mapped?: boolean
  className?: string
}) {
  const { t, format } = useLocale()
  const culprit = frames.find(({ library }) => !library)
  const runs: Frame[][] = []
  for (const frame of frames) {
    const last = runs.at(-1)
    if (last && !!last[0].library === !!frame.library) last.push(frame)
    else runs.push([frame])
  }
  const lines = (run: Frame[]) =>
    run.map((frame, i) => (
      <li key={i} className={cn("wrap-anywhere", frame !== culprit && "text-ink-soft")}>
        {frame.function} <span className="pl-2">{frame.location}</span>
        {frame.code && <Code {...frame.code} />}
      </li>
    ))
  return (
    <div className={cn("font-mono", className)}>
      {!mapped && <p className="mb-2 font-sans text-caution">{t.unmapped}</p>}
      {runs.map((run, i) =>
        run[0].library ? (
          <details key={i} className="text-ink-soft">
            <summary className="w-fit rounded-sm font-sans focus-pen">
              {t.libraryFrames(format(run.length))}
            </summary>
            <ol className="pl-4">{lines(run)}</ol>
          </details>
        ) : (
          <ol key={i}>{lines(run)}</ol>
        ),
      )}
    </div>
  )
}

function Code({ from, line, lines }: NonNullable<Frame["code"]>) {
  return (
    <pre
      tabIndex={0}
      className="my-2 overflow-x-auto rounded-md border bg-wash py-1.5 text-xs focus-pen"
    >
      <code className="grid w-max min-w-full">
        {lines.map((text, i) => (
          <span
            key={i}
            className={cn(
              "grid grid-cols-[5ch_1fr] gap-3 pr-3",
              from + i === line ? "bg-bad-wash text-ink" : "text-ink-soft",
            )}
          >
            <span className="text-right select-none">{from + i}</span>
            <span>{text || " "}</span>
          </span>
        ))}
      </code>
    </pre>
  )
}
