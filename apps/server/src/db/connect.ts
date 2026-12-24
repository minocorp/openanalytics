import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"

export type Db = NodePgDatabase & { $client: Pool }
export type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0]

export async function connect(url: string) {
  const pool = new Pool({ connectionString: url, max: 10 })
  pool.on("error", (error) => console.error(error))
  const db: Db = drizzle(pool, { casing: "snake_case" })
  await migrate(db, { migrationsFolder: `${import.meta.dir}/../../migrations` })
  return { db, close: () => pool.end() }
}
