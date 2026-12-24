import { Field } from "@base-ui/react/field"
import { cn } from "cn"
import type { ComponentProps } from "react"

import { control } from "@openanalytics/ui/lib/styles"

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <Field.Control
      render={
        <textarea
          className={cn(control, "field-sizing-content min-h-16 py-1", className)}
          {...props}
        />
      }
    />
  )
}
