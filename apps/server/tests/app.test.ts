import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"
import { afterAll, expect, test } from "bun:test"

import { contract, tools } from "@openanalytics/contract"

import { permissionsFor } from "../src/access/access.ts"
import { createApp } from "../src/app.ts"
import { batches, projects, secrets, user } from "../src/db/schema.ts"
import { secret } from "../src/db/secrets.ts"
import { forget } from "../src/jobs.ts"
import { CHROME, testDatabase } from "./setup.ts"

const db = await testDatabase()
const first = await createApp({ db, url: "http://localhost:3999", port: 0 })
await first.server.stop(true)
await db.insert(user).values({ id: "me", name: "Me", email: "me@example.com", role: "admin" })
await db
  .insert(projects)
  .values(
    ["one", "two"].map((id) => ({ id, name: id, key: `key-${id}`, domains: [], timeZone: "UTC" })),
  )
const app = await createApp({ db, url: "http://localhost:3999", port: 0 })
afterAll(() => app.server.stop(true))

const token = async (permission: "read" | "write", project: string | null) => {
  const { key } = await app.auth.api.createApiKey({
    body: { userId: "me", name: "test", permissions: permissionsFor(permission, project) },
  })
  return key
}
const [everything, onlyOne, writeOne, writeAll] = await Promise.all([
  token("read", null),
  token("read", "one"),
  token("write", "one"),
  token("write", null),
])

const ask = (path: string, key?: string, init: RequestInit = {}) =>
  fetch(new URL(path, app.server.url), {
    ...init,
    headers: { ...(key && { authorization: `Bearer ${key}` }), "content-type": "application/json" },
  })

const read = async (answer: Response | Promise<Response>) =>
  (await (await answer).json()) as Record<string, any>

async function connect(key: string) {
  const client = new Client({ name: "test", version: "1" })
  await client.connect(
    new StreamableHTTPClientTransport(new URL("/mcp", app.server.url), {
      requestInit: { headers: { authorization: `Bearer ${key}` } },
    }),
  )
  return client
}

const operations = Object.entries(contract).map(([name, { "~orpc": operation }]) => ({
  name,
  method: operation.route.method!,
  changes: operation.route.method !== "GET",
  path: `/api${operation.route.path}`,
}))
const queries: Record<string, string> = {
  breakdown: "by=page",
  trend: "actions[]=/",
  funnel: "steps[]=/&steps[]=signup",
  paths: "action=/",
}
const bodies: Record<string, object> = {
  createProject: { name: "x" },
  updateProject: { name: "x" },
  updateError: { status: "ignored" },
  uploadSourceMap: { file: "a.js", map: "{}" },
  saveGroup: { name: "x", selection: {} },
  describeEvent: { description: "x" },
  sql: { query: "select 1 as one" },
  createToken: { name: "x", permission: "write", project: null },
  invite: { role: "viewer" },
  updateMember: { role: "viewer" },
}
const run = (operation: (typeof operations)[number], project: string, key?: string) => {
  const { name, method } = operation
  const path = operation.path
    .replace("{project}", project)
    .replace("{error}", "1")
    .replace(/\{\w+\}/, "x")
  return ask(queries[name] ? `${path}?${queries[name]}` : path, key, {
    method,
    ...(method !== "GET" && { body: JSON.stringify(bodies[name] ?? {}) }),
  })
}

test("the link for the first account is there only until the account is", () => {
  expect(first.setupLink).toStartWith("http://localhost:3999/login?invite=")
  expect(app.setupLink).toBeNull()
})

test.each(operations)("$name needs an account or a token", async (operation) => {
  const { status } = await run(operation, "one")
  expect(status).toBe(operation.name === "setup" ? 200 : 401)
  expect((await run(operation, "one", "oa_wrong")).status).toBe(status)
})

const inProject = operations.filter(({ path }) => path.includes("{project}"))
const missing = async (answer: Response, project: string) =>
  answer.status === 404 && (await read(answer)).message === `There is no project "${project}"`

test.each(inProject.filter(({ name, changes }) => !changes || name === "sql"))(
  "$name shows a token only its own project",
  async (operation) => {
    const own = await run(operation, "one", onlyOne)
    expect(operation.path).toMatch(own.status === 200 ? /./ : /\{(person|error)\}$/)
    expect(await missing(own, "one")).toBe(false)
    expect(await missing(await run(operation, "two", onlyOne), "two")).toBe(true)
    expect(await missing(await run(operation, "two", everything), "two")).toBe(false)
    expect(await missing(await run(operation, "nope", everything), "nope")).toBe(true)
  },
)

test.each(inProject.filter(({ name, changes }) => changes && name !== "sql"))(
  "$name needs a token that may write to that project",
  async (operation) => {
    expect((await run(operation, "one", onlyOne)).status).toBe(403)
    expect((await run(operation, "one", everything)).status).toBe(403)
    expect(await missing(await run(operation, "two", writeOne), "two")).toBe(true)
  },
)

test("the export is only for those who may see the project", async () => {
  const status = async (project: string, key?: string) =>
    (await ask(`/api/projects/${project}/events.csv`, key)).status
  expect(await status("one")).toBe(401)
  expect(await status("two", onlyOne)).toBe(404)
  expect(await status("one", onlyOne)).toBe(200)
})

test("a token cannot do more than it says", async () => {
  const create = operations.find(({ name }) => name === "createProject")!
  expect((await run(create, "", everything)).status).toBe(403)
  expect((await run(create, "", writeOne)).status).toBe(403)
  for (const operation of operations.filter(({ name }) => /token/i.test(name)))
    expect((await run(operation, "", writeAll)).status).toBe(403)
  const { projects } = await read(ask("/api/projects", onlyOne))
  expect(projects.map(({ id }: { id: string }) => id)).toEqual(["one"])
})

test("projects get a readable id of their own", async () => {
  const create = (name: string) =>
    read(ask("/api/projects", writeAll, { method: "POST", body: JSON.stringify({ name }) }))
  expect(await create("My Shop!")).toMatchObject({
    id: "my-shop",
    name: "My Shop!",
    timeZone: "UTC",
  })
  expect(await create("My shop")).toMatchObject({ id: "my-shop-2" })
  expect(await create("가게")).toMatchObject({ id: "project", name: "가게" })
})

test("filters travel in the address", async () => {
  const answer = await ask(
    "/api/projects/one/breakdown?by=page&limit=5&filters[country]=KR&filters[source]=",
    onlyOne,
  )
  expect(answer.status).toBe(200)
  expect((await read(answer)).link).toContain(encodeURIComponent('{"source":"","country":"KR"}'))
  expect((await ask("/api/projects/one/overview?filters[nope]=1", onlyOne)).status).toBe(400)
  expect((await ask("/api/projects/one/overview?period=1d", onlyOne)).status).toBe(400)
})

test("agents get the same answer as the API", async () => {
  const client = await connect(onlyOne)
  const { tools: listed } = await client.listTools()
  expect(listed.map(({ name }) => name)).toEqual(Object.keys(tools))
  expect(listed.every(({ description }) => description)).toBe(true)
  const result = await client.callTool({ name: "overview", arguments: { project: "one" } })
  expect(result.structuredContent).toEqual(await read(ask("/api/projects/one/overview", onlyOne)))
  const refused = await client.callTool({ name: "overview", arguments: { project: "two" } })
  expect(refused).toMatchObject({ isError: true })
  expect(JSON.stringify(refused.content)).toContain("There is no project")
  await client.close()
  expect((await ask("/mcp", undefined, { method: "POST", body: "{}" })).status).toBe(401)
})

test("the API describes itself", async () => {
  const description = await read(ask("/api/openapi.json"))
  expect(Object.keys(description.paths)).toContain("/projects/{project}/overview")
})

test("any site may load the script and send events", async () => {
  const script = await ask("/oa.js")
  expect(script.headers.get("content-type")).toContain("javascript")
  expect(script.headers.get("access-control-allow-origin")).toBe("*")
  expect((await script.text()).length).toBeLessThan(20_000)
  expect((await ask("/e", undefined, { method: "OPTIONS" })).status).toBe(204)
  const sent = await fetch(new URL("/e", app.server.url), {
    method: "POST",
    headers: { "user-agent": CHROME },
    body: JSON.stringify({
      key: "key-two",
      id: crypto.randomUUID(),
      visit: crypto.randomUUID(),
      events: [{ name: "page_view", ago: 0, path: "/" }],
    }),
  })
  expect(sent.status).toBe(200)
  const install = await read(ask("/api/projects/two/install", everything))
  expect(install).toMatchObject({ receiving: true, lastEvent: { path: "/", traffic: "real" } })
})

test("yesterday's visitors cannot be recognized for long", async () => {
  const now = new Date()
  const old = new Date(now.getTime() - 4 * 86_400_000)
  await db.insert(batches).values({ projectId: "one", id: crypto.randomUUID(), receivedAt: old })
  await db.insert(secrets).values({ name: "visitors 2020-01-01", value: "x", createdAt: old })
  await secret(db, "visitors 2020-01-04")
  await forget(db, now)
  const names = (await db.select().from(secrets)).map(({ name }) => name)
  expect(names).toContain("auth")
  expect(names).toContain("visitors 2020-01-04")
  expect(names).not.toContain("visitors 2020-01-01")
})
