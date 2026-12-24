import { ORPCError } from "@orpc/server"
import { eq } from "drizzle-orm"

import type { Context } from "../context.ts"
import type { Db } from "../db/connect.ts"
import { projects, user } from "../db/schema.ts"
import type { Auth } from "./auth.ts"

export type Access = {
  userId: string | null
  projectId: string | null
  canWrite: boolean
  isAdmin: boolean
}

export const EVERY_PROJECT = "*"

export function permissionsFor(permission: "read" | "write", project: string | null) {
  return { [project ?? EVERY_PROJECT]: permission === "write" ? ["read", "write"] : ["read"] }
}

export function readPermissions(permissions: Record<string, string[]> | null | undefined) {
  const [[project, actions]] = Object.entries(permissions ?? { "": [] })
  return {
    projectId: project === EVERY_PROJECT ? null : project,
    canWrite: actions.includes("write"),
  }
}

async function isAdministrator(db: Db, id: string) {
  const [owner] = await db.select({ role: user.role }).from(user).where(eq(user.id, id))
  return owner?.role === "admin"
}

export async function accessOf(db: Db, auth: Auth, headers: Headers): Promise<Access | null> {
  const key = headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1]
  if (key) {
    const { valid, key: token } = await auth.api.verifyApiKey({ body: { key } })
    if (!valid || !token) return null
    const { projectId, canWrite } = readPermissions(token.permissions)
    return {
      userId: null,
      projectId,
      canWrite: canWrite && (await isAdministrator(db, token.referenceId)),
      isAdmin: false,
    }
  }
  const session = await auth.api.getSession({ headers })
  if (!session) return null
  const isAdmin = await isAdministrator(db, session.user.id)
  return { userId: session.user.id, projectId: null, canWrite: isAdmin, isAdmin }
}

export function signedIn({ access }: Context) {
  if (!access) throw new ORPCError("UNAUTHORIZED")
  return access
}

export function allowedToWrite(context: Context) {
  const access = signedIn(context)
  if (!access.canWrite) throw new ORPCError("FORBIDDEN", { message: "You may only read" })
  return access
}

export async function projectOf(context: Context, id: string) {
  const { projectId } = signedIn(context)
  const [project] =
    projectId === null || projectId === id
      ? await context.db.select().from(projects).where(eq(projects.id, id))
      : []
  if (!project) throw new ORPCError("NOT_FOUND", { message: `There is no project "${id}"` })
  return project
}
