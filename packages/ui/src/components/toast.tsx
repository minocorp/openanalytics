import { Toast as Base } from "@base-ui/react/toast"
import { XIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@openanalytics/ui/components/button"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

export const useToast = Base.useToastManager

function Toasts() {
  const { t } = useLocale()
  const { toasts } = Base.useToastManager()
  return toasts.map((toast) => (
    <Base.Root
      key={toast.id}
      toast={toast}
      className="flex items-center gap-3 rounded-md bg-ink py-1.5 pr-1.5 pl-3 text-paper shadow-md transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0"
    >
      <div className="flex-1">
        <Base.Title className="font-medium" />
        <Base.Description className="text-xs" />
      </div>
      <Base.Close
        render={
          <Button variant="ghost" size="sm" icon aria-label={t.close} className="text-paper">
            <XIcon />
          </Button>
        }
      />
    </Base.Root>
  ))
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Base.Provider>
      {children}
      <Base.Portal>
        <Base.Viewport className="fixed right-4 bottom-4 z-50 flex w-[min(340px,calc(100vw-32px))] flex-col gap-2">
          <Toasts />
        </Base.Viewport>
      </Base.Portal>
    </Base.Provider>
  )
}
