import { apiKey } from "@better-auth/api-key"
import { passkey } from "@better-auth/passkey"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError } from "better-auth/api"
import { and, eq, gt } from "drizzle-orm"
import { z } from "zod"

import type { Db } from "../db/connect.ts"
import * as schema from "../db/schema.ts"
import { secret } from "../db/secrets.ts"

const Invitation = z.object({
  code: z.string(),
  name: z.string().trim().min(1).max(100),
  email: z.email().toLowerCase(),
})

function readJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const needsSetup = async (db: Db) => (await db.$count(schema.user)) === 0

export async function createAuth({ db, url }: { db: Db; url: string }) {
  const setupCode = crypto.getRandomValues(new Uint8Array(16)).toHex()

  async function invited(context: string | null | undefined) {
    const { data } = Invitation.safeParse(readJson(context ?? ""))
    if (data?.code === setupCode && (await needsSetup(db))) return { ...data, role: "admin" }
    const [invitation] = data
      ? await db
          .select({ role: schema.invitations.role })
          .from(schema.invitations)
          .where(
            and(
              eq(schema.invitations.code, data.code),
              gt(schema.invitations.expiresAt, new Date()),
            ),
          )
      : []
    if (!data || !invitation)
      throw new APIError("FORBIDDEN", { message: "This link is no longer valid" })
    if (await db.$count(schema.user, eq(schema.user.email, data.email)))
      throw new APIError("CONFLICT", { message: "This email address already has an account" })
    return { ...data, role: invitation.role }
  }

  const auth = betterAuth({
    baseURL: url,
    basePath: "/api/auth",
    secret: await secret(db, "auth"),
    telemetry: { enabled: false },
    logger: {
      level: "error",
      log(_, message, ...details) {
        if (!details.some((detail) => detail instanceof APIError))
          console.error(message, ...details)
      },
    },
    user: {
      additionalFields: {
        role: { type: ["admin", "viewer"], defaultValue: "viewer", input: false },
      },
    },
    session: { expiresIn: 90 * 24 * 3600, updateAge: 24 * 3600 },
    database: drizzleAdapter(db, { provider: "pg", schema }),
    plugins: [
      apiKey({ defaultPrefix: "oa_", rateLimit: { enabled: false } }),
      passkey({
        rpName: "OpenAnalytics",
        rpID: new URL(url).hostname,
        origin: new URL(url).origin,
        registration: {
          requireSession: false,
          resolveUser: async ({ context }) => {
            const { email } = await invited(context)
            return { id: email, name: email }
          },
          afterVerification: async ({ ctx, context }) => {
            const { code, name, email, role } = await invited(context)
            const user = await ctx.context.internalAdapter.createUser(
              { name, email, role },
              { method: "passkey" },
            )
            await db.delete(schema.invitations).where(eq(schema.invitations.code, code))
            return { userId: user.id }
          },
        },
      }),
    ],
  })

  return { auth, setupLink: `${url}/login?invite=${setupCode}` }
}

export type Auth = Awaited<ReturnType<typeof createAuth>>["auth"]
