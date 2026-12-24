import { eq } from "drizzle-orm"

import type { Db } from "./connect.ts"
import { secrets } from "./schema.ts"

export async function secret(db: Db, name: string) {
  const value = crypto.getRandomValues(new Uint8Array(32)).toHex()
  await db.insert(secrets).values({ name, value }).onConflictDoNothing()
  const [row] = await db.select().from(secrets).where(eq(secrets.name, name))
  return row.value
}
