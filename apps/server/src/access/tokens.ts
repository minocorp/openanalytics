import { ORPCError } from "@orpc/server"
import { and, desc, eq } from "drizzle-orm"

import { api, type Context } from "../context.ts"
import { apikey } from "../db/schema.ts"
import { allowedToWrite, permissionsFor, projectOf, readPermissions, signedIn } from "./access.ts"
import { needsSetup } from "./auth.ts"

function person(context: Context) {
  const { userId } = signedIn(context)
  if (!userId) throw new ORPCError("FORBIDDEN", { message: "Only a person can manage tokens" })
  return userId
}

export const setup = api.setup.handler(async ({ context }) => ({
  needed: await needsSetup(context.db),
}))

export const tokens = api.tokens.handler(async ({ context }) => {
  const rows = await context.db
    .select()
    .from(apikey)
    .where(eq(apikey.referenceId, person(context)))
    .orderBy(desc(apikey.createdAt))
  return rows.map((row) => {
    const { projectId, canWrite } = readPermissions(JSON.parse(row.permissions ?? "null"))
    return {
      id: row.id,
      name: row.name ?? "",
      start: row.start ?? "",
      permission: canWrite ? "write" : "read",
      project: projectId,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastRequest?.toISOString() ?? null,
    }
  })
})

export const createToken = api.createToken.handler(async ({ context, input }) => {
  const userId = person(context)
  if (input.permission === "write") allowedToWrite(context)
  if (input.project !== null) await projectOf(context, input.project)
  const { key } = await context.auth.api.createApiKey({
    body: {
      userId,
      name: input.name,
      permissions: permissionsFor(input.permission, input.project),
    },
  })
  return { token: key }
})

export const revokeToken = api.revokeToken.handler(async ({ context, input }) => {
  const [gone] = await context.db
    .delete(apikey)
    .where(and(eq(apikey.id, input.id), eq(apikey.referenceId, person(context))))
    .returning({ id: apikey.id })
  if (!gone) throw new ORPCError("NOT_FOUND")
  return gone
})
