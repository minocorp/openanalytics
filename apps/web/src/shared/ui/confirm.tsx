import { useState } from "react"

import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Dialog, DialogClose } from "@openanalytics/ui/components/dialog"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"

const texts = { en: "Cancel", ko: "취소" }

export function Confirm({
  action,
  title,
  body,
  size = "sm",
  typed,
  disabled,
  onConfirm,
}: {
  action: string
  title: string
  body: string
  size?: "sm" | "md"
  typed?: { label: string; text: string }
  disabled?: boolean
  onConfirm: () => Promise<unknown>
}) {
  const cancel = useText(texts)
  const [open, setOpen] = useState(false)
  const [given, setGiven] = useState("")
  const [isPending, setPending] = useState(false)
  const confirm = async () => {
    setPending(true)
    try {
      await onConfirm()
      setOpen(false)
    } finally {
      setPending(false)
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={title}
      description={body}
      trigger={
        <Button size={size} disabled={disabled}>
          {action}
        </Button>
      }
      footer={
        <>
          <DialogClose>
            <Button>{cancel}</Button>
          </DialogClose>
          <Button
            variant="danger"
            loading={isPending}
            disabled={typed && given !== typed.text}
            onClick={confirm}
          >
            {action}
          </Button>
        </>
      }
    >
      {typed && (
        <Field label={typed.label}>
          <Input value={given} onValueChange={setGiven} autoComplete="off" />
        </Field>
      )}
    </Dialog>
  )
}
