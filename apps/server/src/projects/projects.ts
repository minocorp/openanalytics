import { ORPCError } from "@orpc/server"
import { asc, desc, eq } from "drizzle-orm"

import { type Access, allowedToWrite, projectOf, signedIn } from "../access/access.ts"
import { api } from "../context.ts"
import { events, issues, projects as table } from "../db/schema.ts"
import { send } from "../errors/alerts.ts"
import { withFreeId } from "../slug.ts"

type Row = typeof table.$inferSelect

const snippet = (url: string, { key }: Pick<Row, "key">) =>
  `<script defer src="${url}/oa.js" data-key="${key}"></script>`

const shown = (url: string, { canWrite }: Access, row: Row) => {
  const { createdAt: _, webhook, ...open } = row
  return { ...open, webhook: canWrite ? webhook : null, snippet: snippet(url, row) }
}

export const projects = api.projects.handler(async ({ context }) => {
  const access = signedIn(context)
  const rows = await context.db
    .select()
    .from(table)
    .where(access.projectId === null ? undefined : eq(table.id, access.projectId))
    .orderBy(asc(table.createdAt))
  return { projects: rows.map((row) => shown(context.url, access, row)) }
})

export const createProject = api.createProject.handler(async ({ context, input }) => {
  const access = allowedToWrite(context)
  if (access.projectId !== null)
    throw new ORPCError("FORBIDDEN", { message: "This token is for one project" })
  const key = `oa_pub_${crypto.getRandomValues(new Uint8Array(12)).toHex()}`
  const created = await withFreeId(input.name, "project", async (id) => {
    const [row] = await context.db
      .insert(table)
      .values({ ...input, id, key })
      .onConflictDoNothing({ target: table.id })
      .returning()
    return row
  })
  return shown(context.url, access, created)
})

export const updateProject = api.updateProject.handler(async ({ context, input }) => {
  const access = allowedToWrite(context)
  const { project: id, ...changes } = input
  const project = await projectOf(context, id)
  if (!Object.keys(changes).length) return shown(context.url, access, project)
  const [changed] = await context.db
    .update(table)
    .set(changes)
    .where(eq(table.id, project.id))
    .returning()
  return shown(context.url, access, changed)
})

export const deleteProject = api.deleteProject.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const { id } = await projectOf(context, input.project)
  await context.db.transaction(async (tx) => {
    await tx.delete(events).where(eq(events.projectId, id))
    await tx.delete(issues).where(eq(issues.projectId, id))
    await tx.delete(table).where(eq(table.id, id))
  })
  return { id }
})

export const testWebhook = api.testWebhook.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  if (!project.webhook) throw new ORPCError("BAD_REQUEST", { message: "There is no webhook" })
  return send(project.webhook, {
    text: `${project.name}\nNew and returned errors will be sent here.`,
    project: project.id,
    total: 0,
    errors: [],
  })
})

export const checkInstall = api.checkInstall.handler(async ({ context, input }) => {
  const project = await projectOf(context, input.project)
  const [last] = await context.db
    .select({ name: events.name, path: events.path, at: events.at, traffic: events.traffic })
    .from(events)
    .where(eq(events.projectId, project.id))
    .orderBy(desc(events.at))
    .limit(1)
  return {
    receiving: last !== undefined,
    lastEvent: last ? { ...last, at: last.at.toISOString() } : null,
    snippet: snippet(context.url, project),
  }
})
