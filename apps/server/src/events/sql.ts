import { ORPCError } from "@orpc/server"
import { sql as part } from "drizzle-orm"
import { Client, DatabaseError, escapeIdentifier, escapeLiteral } from "pg"

import { projectOf } from "../access/access.ts"
import { api } from "../context.ts"
import type { Db } from "../db/connect.ts"
import { readers } from "../db/schema.ts"
import { secret } from "../db/secrets.ts"
import { recent } from "../recent.ts"

const MOST_ROWS = 1000
const LONGEST_ROW = 40_000
const MOST_AT_ONCE = 4
const READABLE = ["events", "sessions", "people", "issues", "releases"]

const prepared = recent<{ user: string; password: string }>(100)

async function prepare(db: Db) {
  const password = await secret(db, "reader")
  const { rows } = await db.execute<{ name: string }>(part`select current_database() as name`)
  const user = `${rows[0].name}_reader`
  const role = escapeIdentifier(user)
  await db.transaction(async (tx) => {
    await tx.execute(part`select pg_advisory_xact_lock(hashtextextended(${user}, 0))`)
    const { rowCount } = await tx.execute(part`select 1 from pg_roles where rolname = ${user}`)
    await tx.execute(
      part.raw(
        `${rowCount ? "alter" : "create"} role ${role} login nosuperuser nobypassrls connection limit ${MOST_AT_ONCE} password ${escapeLiteral(password)}`,
      ),
    )
    await tx.execute(part.raw(`grant select on ${READABLE.join(", ")} to ${role}`))
  })
  return { user, password }
}

const refused = (message: string) => new ORPCError("BAD_REQUEST", { message })

export const sql = api.sql.handler(async ({ context, input }) => {
  const { db } = context
  const project = await projectOf(context, input.project)
  const url = new URL(db.$client.options.connectionString!)
  const reader = await prepared.get(url.href, () => prepare(db))
  url.username = reader.user
  url.password = reader.password

  const client = new Client({ connectionString: url.href })
  client.on("error", console.error)
  await client.connect()
  let pid: number | undefined
  try {
    const { rows: own } = await client.query<{ pid: number }>("select pg_backend_pid() as pid")
    pid = own[0].pid
    await db
      .insert(readers)
      .values({ pid, projectId: project.id })
      .onConflictDoUpdate({ target: readers.pid, set: { projectId: project.id } })
    await client.query("begin read only")
    await client.query("set local statement_timeout = '10s'")
    const query = input.query.trim().replace(/;$/, "")
    const { rows } = await client.query<{ row: string | null }>({
      text: `select case when octet_length(row) <= ${LONGEST_ROW} then row end as row
        from (select row_to_json(answer)::text as row from (${query}\n) as answer limit ${MOST_ROWS + 1}) as answers`,
      queryMode: "extended",
    } as { text: string })
    if (rows.some(({ row }) => row === null))
      throw refused("A row is too large. Select fewer columns or shorten the texts")
    return {
      rows: rows.slice(0, MOST_ROWS).map(({ row }) => JSON.parse(row!) as Record<string, unknown>),
      cut: rows.length > MOST_ROWS,
    }
  } catch (error) {
    throw error instanceof DatabaseError ? refused(error.message) : error
  } finally {
    await client.end()
    if (pid !== undefined) await db.delete(readers).where(part`${readers.pid} = ${pid}`)
  }
})
