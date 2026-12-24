import { ORPCError } from "@orpc/server"
import { and, asc, eq } from "drizzle-orm"

import { allowedToWrite, projectOf } from "../access/access.ts"
import { api } from "../context.ts"
import { groups as table } from "../db/schema.ts"
import { withFreeId } from "../slug.ts"

const shown = { id: table.id, name: table.name, selection: table.selection }

export const groups = api.groups.handler(async ({ context, input }) => {
  const project = await projectOf(context, input.project)
  const rows = await context.db
    .select(shown)
    .from(table)
    .where(eq(table.projectId, project.id))
    .orderBy(asc(table.name))
  return { groups: rows }
})

export const saveGroup = api.saveGroup.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  const { name, selection } = input
  return withFreeId(name, "group", async (id) => {
    const [row] = await context.db
      .insert(table)
      .values({ projectId: project.id, id, name, selection })
      .onConflictDoNothing()
      .returning(shown)
    return row
  })
})

export const deleteGroup = api.deleteGroup.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  const [gone] = await context.db
    .delete(table)
    .where(and(eq(table.projectId, project.id), eq(table.id, input.group)))
    .returning({ id: table.id })
  if (!gone) throw new ORPCError("NOT_FOUND")
  return gone
})
