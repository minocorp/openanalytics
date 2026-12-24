import { passkeyClient } from "@better-auth/passkey/client"
import { createAuthClient } from "better-auth/client"

export const auth = createAuthClient({ plugins: [passkeyClient()] })

export async function orThrow<Data>(
  answer: Promise<{ data: Data; error: { message?: string } | null } | undefined>,
) {
  const { data, error } = (await answer) ?? {}
  if (error) throw new Error(error.message)
  return data
}
