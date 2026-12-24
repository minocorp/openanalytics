import { ORPCError } from "@orpc/server"
import { asc, eq, gt } from "drizzle-orm"

import { api, type Context } from "../context.ts"
import { DAY } from "../dates.ts"
import type { Transaction } from "../db/connect.ts"
import { invitations, user } from "../db/schema.ts"
import { signedIn } from "./access.ts"

const shown = { id: user.id, name: user.name, email: user.email, role: user.role }

function administrator(context: Context) {
  const { userId, isAdmin } = signedIn(context)
  if (!userId || !isAdmin)
    throw new ORPCError("FORBIDDEN", { message: "Only an administrator can manage the team" })
  return userId
}

async function keepAnAdministrator(tx: Transaction, id: string) {
  const administrators = await tx
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, "admin"))
    .orderBy(asc(user.id))
    .for("update")
  if (administrators.every((one) => one.id === id))
    throw new ORPCError("CONFLICT", { message: "The team needs an administrator" })
}

export const me = api.me.handler(({ context }) => {
  const { userId, canWrite, isAdmin } = signedIn(context)
  if (!userId) throw new ORPCError("FORBIDDEN", { message: "Only a person can ask this" })
  return { id: userId, canWrite, isAdmin }
})

export const members = api.members.handler(async ({ context }) => {
  administrator(context)
  const { db } = context
  const [people, invited] = await Promise.all([
    db.select(shown).from(user).orderBy(asc(user.createdAt)),
    db
      .select()
      .from(invitations)
      .where(gt(invitations.expiresAt, context.now()))
      .orderBy(asc(invitations.expiresAt)),
  ])
  return {
    members: people,
    invitations: invited.map(({ id, role, expiresAt }) => ({
      id,
      role,
      expiresAt: expiresAt.toISOString(),
    })),
  }
})

export const invite = api.invite.handler(async ({ context, input }) => {
  const createdBy = administrator(context)
  const code = crypto.getRandomValues(new Uint8Array(16)).toHex()
  await context.db.insert(invitations).values({
    id: crypto.randomUUID(),
    code,
    role: input.role,
    createdBy,
    expiresAt: new Date(context.now().getTime() + 7 * DAY),
  })
  return { link: `${context.url}/login?invite=${code}` }
})

export const cancelInvitation = api.cancelInvitation.handler(async ({ context, input }) => {
  administrator(context)
  const [gone] = await context.db
    .delete(invitations)
    .where(eq(invitations.id, input.id))
    .returning({ id: invitations.id })
  if (!gone) throw new ORPCError("NOT_FOUND")
  return gone
})

export const updateMember = api.updateMember.handler(async ({ context, input }) => {
  administrator(context)
  return context.db.transaction(async (tx) => {
    if (input.role !== "admin") await keepAnAdministrator(tx, input.id)
    const [changed] = await tx
      .update(user)
      .set({ role: input.role })
      .where(eq(user.id, input.id))
      .returning(shown)
    if (!changed) throw new ORPCError("NOT_FOUND")
    return changed
  })
})

export const removeMember = api.removeMember.handler(async ({ context, input }) => {
  administrator(context)
  return context.db.transaction(async (tx) => {
    await keepAnAdministrator(tx, input.id)
    const [gone] = await tx.delete(user).where(eq(user.id, input.id)).returning({ id: user.id })
    if (!gone) throw new ORPCError("NOT_FOUND")
    return gone
  })
})
