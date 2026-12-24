import { and, eq, type SQL, sql } from "drizzle-orm"

import { events } from "../db/schema.ts"

export const actionOf = ({ name, path }: { name: string; path: string }) =>
  name === "page_view" ? path : name

export const happened = (action: string): SQL => {
  const mark = action.indexOf("?")
  const name = mark < 0 ? action : action.slice(0, mark)
  const wanted = mark < 0 ? [] : [...new URLSearchParams(action.slice(mark + 1))]
  const matches = and(
    ...wanted.map(([key, value]) =>
      name === "error" && key === "id"
        ? sql`${events.issueId} = ${Number(value) || 0}::int`
        : sql`${events.properties} ->> ${key} = ${value}`,
    ),
  )
  if (!name.startsWith("/")) return and(eq(events.name, name), matches)!
  const onPage = name.endsWith("*")
    ? sql`starts_with(${events.path}, ${name.slice(0, -1)})`
    : eq(events.path, name)
  return sql`(${events.name} = 'page_view' and (${matches ? sql`${events.path} = ${action} or ` : sql``}${and(onPage, matches)}))`
}
