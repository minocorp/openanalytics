import { Input as Base } from "@base-ui/react/input"
import { cn } from "cn"

import { control } from "@openanalytics/ui/lib/styles"

export function Input({ className, ...props }: Base.Props) {
  return <Base className={cn(control, "h-control", className)} {...props} />
}
