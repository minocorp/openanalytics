const box =
  "focus-pen w-full min-w-0 rounded-md border bg-paper px-3 text-sm text-ink disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-bad pointer-coarse:text-base"

export const control = `${box} border-rule-strong placeholder:text-ink-soft`

export const picker = `${box} flex h-control items-center gap-2 border-edge text-left font-medium shadow-sm hover:bg-wash data-popup-open:bg-wash [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-soft`

export const float = "rounded-lg border border-edge bg-float text-sm text-ink shadow-md"

export const popup = `${float} max-h-(--available-height) overflow-y-auto outline-none transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0`

export const list = "p-1"
export const item =
  "flex min-h-control items-center gap-2 rounded-md px-2 outline-none select-none data-disabled:opacity-50 data-highlighted:bg-press [&_svg]:size-4 [&_svg]:shrink-0"
