import { oc } from "@orpc/contract"
import { z } from "zod"

const Token = z.object({
  id: z.string(),
  name: z.string(),
  start: z.string(),
  permission: z.enum(["read", "write"]),
  project: z.string().nullable(),
  createdAt: z.iso.datetime(),
  lastUsedAt: z.iso.datetime().nullable(),
})
export type Token = z.infer<typeof Token>

export const setup = oc
  .route({
    method: "GET",
    path: "/setup",
    description: "Whether the first account is still missing.",
  })
  .output(z.object({ needed: z.boolean() }))

export const tokens = oc
  .route({ method: "GET", path: "/tokens", description: "Your tokens, without their secrets." })
  .output(z.array(Token))

export const createToken = oc
  .route({ method: "POST", path: "/tokens", description: "Creates a token and shows it once." })
  .input(
    z.object({
      name: z.string().trim().min(1).max(32),
      permission: z.enum(["read", "write"]),
      project: z.string().nullable(),
    }),
  )
  .output(z.object({ token: z.string() }))

export const revokeToken = oc
  .route({ method: "DELETE", path: "/tokens/{id}", description: "Stops a token from working." })
  .input(z.object({ id: z.string() }))
  .output(z.object({ id: z.string() }))

export const roles = ["admin", "viewer"] as const
export type Role = (typeof roles)[number]
const role = z.enum(roles).describe("A viewer sees everything and changes nothing")

const Member = z.object({ id: z.string(), name: z.string(), email: z.string(), role })
export type Member = z.infer<typeof Member>

export const me = oc
  .route({ method: "GET", path: "/me", description: "Who is asking and what they may do." })
  .output(z.object({ id: z.string(), canWrite: z.boolean(), isAdmin: z.boolean() }))

export const members = oc
  .route({ method: "GET", path: "/members", description: "Who can sign in to this server." })
  .output(
    z.object({
      members: z.array(Member),
      invitations: z.array(z.object({ id: z.string(), role, expiresAt: z.iso.datetime() })),
    }),
  )

export const invite = oc
  .route({
    method: "POST",
    path: "/invitations",
    description: "Makes a link with which one person can create an account, within 7 days.",
  })
  .input(z.object({ role }))
  .output(z.object({ link: z.string() }))

export const cancelInvitation = oc
  .route({ method: "DELETE", path: "/invitations/{id}", description: "Stops a link from working." })
  .input(z.object({ id: z.string() }))
  .output(z.object({ id: z.string() }))

export const updateMember = oc
  .route({ method: "PATCH", path: "/members/{id}", description: "Changes what a member may do." })
  .input(z.object({ id: z.string(), role }))
  .output(Member)

export const removeMember = oc
  .route({
    method: "DELETE",
    path: "/members/{id}",
    description: "Removes an account with its passkeys and tokens.",
  })
  .input(z.object({ id: z.string() }))
  .output(z.object({ id: z.string() }))
