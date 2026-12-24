import { expect, test } from "bun:test"

import { sessions } from "../src/db/schema.ts"
import { testClient, testIngest } from "./setup.ts"

const { db, clock, post, batch } = await testIngest()
const client = testClient(db, () => clock.now)
await post(batch([{ path: "/a" }, { path: "/b" }]))
await post(batch([{ path: "/secret" }], { key: "other" }))

const ask = (query: string, project = "app") => client.sql({ project, query })

test("a question in SQL sees only its own project", async () => {
  expect(
    await ask("select path, count(*) as times from events group by path order by path;"),
  ).toEqual({
    rows: [
      { path: "/a", times: 1 },
      { path: "/b", times: 1 },
    ],
    cut: false,
  })
  expect((await ask("select path from events", "other")).rows).toEqual([{ path: "/secret" }])
  for (const table of ["sessions", "people", "issues", "releases"])
    expect((await ask(`select * from ${table} where project_id <> 'app'`)).rows).toEqual([])
  expect(await ask("select * from generate_series(1, 5000) -- all")).toMatchObject({ cut: true })
})

test("two projects can ask at the same time", async () => {
  const answers = await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      ask("select pg_sleep(0.05), path from events limit 1", i % 2 ? "app" : "other"),
    ),
  )
  expect(answers.map(({ rows }) => rows[0].path === "/secret")).toEqual([true, false, true, false])
})

test.each([
  "select * from projects",
  "select * from secrets",
  "select * from source_maps",
  "select * from readers",
  "select * from auth.user",
  "select * from auth.apikey",
  "delete from events returning *",
  "with gone as (delete from events returning *) select * from gone",
  "select 1) as a; delete from events; --",
  "select 1; select 2",
  "select set_config('role', 'postgres', true)",
  "select set_config('session_authorization', 'postgres', true)",
  "select pg_read_file('/etc/passwd')",
  "select query_to_xml('select * from projects', true, true, '')",
  "select lo_import('/etc/passwd')",
  "select repeat('x', 100000) as text",
  "nonsense",
  "",
])("refuses %s", async (query) => {
  const refusal: unknown = await ask(query).catch((error: unknown) => error)
  expect(refusal).toMatchObject({ code: "BAD_REQUEST" })
})

test("nothing that a question changes is left behind", async () => {
  const { rows } = await ask(
    "select set_config('row_security', 'off', true), (select count(*) from events) as times",
  )
  expect(rows[0].times).toBe(2)
  await ask("select pg_advisory_lock(1), set_config('statement_timeout', '0', false)")
  const { rows: held } = await db.execute(
    "select 1 from pg_locks where locktype = 'advisory' and database = (select oid from pg_database where datname = current_database())",
  )
  expect(held).toEqual([])
  expect(await db.$count(sessions)).toBe(2)
})
