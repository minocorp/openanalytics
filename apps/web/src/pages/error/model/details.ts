import type { api, Frame } from "@/shared/api"

export type Details = Awaited<ReturnType<typeof api.error.call>>

export const placeOf = ({ file, line, column }: Frame, mapped: boolean) =>
  mapped ? `${file}:${line}` : `${file}:${line}:${column}`
