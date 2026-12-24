import { Button as Base } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type { ReactNode } from "react"

import { Spinner } from "@openanalytics/ui/components/spinner"

const button = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border font-medium whitespace-nowrap focus-pen select-none disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-ink bg-ink text-paper not-data-disabled:hover:bg-ink/85",
        secondary:
          "border-edge bg-paper shadow-sm not-data-disabled:hover:bg-wash not-data-disabled:active:bg-press data-popup-open:bg-wash",
        ghost:
          "border-transparent text-ink-soft not-data-disabled:hover:bg-wash not-data-disabled:hover:text-ink not-data-disabled:active:bg-press data-popup-open:bg-wash data-popup-open:text-ink",
        danger:
          "border-edge bg-paper text-bad shadow-sm not-data-disabled:hover:bg-bad-wash not-data-disabled:active:bg-bad-wash",
      },
      size: {
        sm: "h-control-sm px-2 text-xs",
        md: "h-control px-3 text-sm",
        lg: "h-control-lg px-4 text-sm",
      },
      icon: { true: "aspect-square px-0", false: "" },
    },
  },
)

type Props = Omit<Base.Props, "children"> &
  Pick<VariantProps<typeof button>, "variant" | "size"> & {
    loading?: boolean
  } & (
    | { icon?: false; children: ReactNode }
    | { icon: true; children: ReactNode; "aria-label": string }
  )

export function Button({
  variant = "secondary",
  size = "md",
  icon = false,
  loading = false,
  disabled,
  className,
  children,
  ...props
}: Props) {
  return (
    <Base
      className={cn(button({ variant, size, icon }), className)}
      disabled={disabled || loading}
      focusableWhenDisabled={loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-1.5 opacity-0">{children}</span>
          <Spinner className="absolute" />
        </>
      ) : (
        children
      )}
    </Base>
  )
}
