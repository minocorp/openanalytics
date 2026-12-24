import { Dialog as Base } from "@base-ui/react/dialog"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import type { ReactElement, ReactNode } from "react"

import { Button } from "@openanalytics/ui/components/button"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export function Dialog({
  trigger,
  open,
  onOpenChange,
  placement = "center",
  title,
  description,
  footer,
  children,
}: {
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: "center" | "side"
  title: ReactNode
  description?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  const { t } = useLocale()
  return (
    <Base.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Base.Trigger render={trigger} />}
      <Base.Portal>
        <Base.Backdrop
          className={cn(
            "fixed inset-0 z-40 transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0",
            placement === "center" && "bg-shade",
          )}
        />
        <Base.Popup
          className={cn(
            "fixed z-40 flex flex-col border-edge bg-paper shadow-md transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0",
            placement === "center"
              ? "top-1/2 left-1/2 max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] -translate-1/2 rounded-lg border"
              : "inset-y-0 right-0 w-[min(440px,100vw)] border-l",
          )}
        >
          <header className="flex items-start gap-3 px-5 pt-4 pb-2">
            <div className="min-w-0 flex-1">
              <Base.Title className="text-base font-semibold wrap-anywhere">{title}</Base.Title>
              {description && (
                <Base.Description className="text-ink-soft">{description}</Base.Description>
              )}
            </div>
            {!footer && (
              <Base.Close
                render={
                  <Button variant="ghost" icon aria-label={t.close}>
                    <XIcon />
                  </Button>
                }
              />
            )}
          </header>
          {children && (
            <div
              tabIndex={placement === "side" ? 0 : -1}
              className="min-h-0 flex-1 overflow-y-auto px-5 py-2 focus-pen -outline-offset-2"
            >
              {children}
            </div>
          )}
          {footer && (
            <footer className="flex flex-wrap justify-end gap-2 px-5 pt-2 pb-5">{footer}</footer>
          )}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  )
}

export function DialogClose({ children }: { children: ReactElement }) {
  return <Base.Close render={children} />
}
