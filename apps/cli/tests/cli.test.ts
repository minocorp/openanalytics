import { afterAll, beforeEach, expect, test } from "bun:test"
import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

let asked: { url: URL; method: string; token: string | null; body: unknown }[] = []
let answer = () => Response.json({ projects: [] })

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    asked.push({
      url: new URL(request.url),
      method: request.method,
      token: request.headers.get("authorization"),
      body: request.method === "GET" ? null : await request.json(),
    })
    return answer()
  },
})
afterAll(() => server.stop(true))
beforeEach(() => {
  asked = []
  answer = () => Response.json({ projects: [] })
})

async function run(...args: string[]) {
  const process = Bun.spawn(["bun", `${import.meta.dir}/../src/main.ts`, ...args], {
    env: { ...Bun.env, OPENANALYTICS_URL: server.url.href, OPENANALYTICS_TOKEN: "oa_x" },
    stdout: "pipe",
    stderr: "pipe",
  })
  const [out, error] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ])
  return { out, error, code: await process.exited }
}

test("lists its commands and the options of each", async () => {
  expect((await run()).out).toContain("breakdown")
  const { out } = await run("breakdown", "--help")
  expect(out).toContain("--by page|entry_page")
  expect(out).toContain(
    "--project string\n      The id of a project, as listed by projects. Required",
  )
})

test("asks the API with the token and prints its answer", async () => {
  const { out, code } = await run("projects")
  expect([out, code]).toEqual(['{"projects":[]}\n', 0])
  expect(asked[0]).toMatchObject({ token: "Bearer oa_x", method: "GET" })
  expect(asked[0].url.pathname).toBe("/api/projects")
})

test("sends filters and numbers as the API reads them", async () => {
  const scope = ["--project", "my shop", "--by", "page", "--limit", "5"]
  await run("breakdown", ...scope, "--filters", "country=KR", "--filters", "page=/a?b=c")
  const { pathname, searchParams } = asked[0].url
  expect(pathname).toBe("/api/projects/my%20shop/breakdown")
  expect(Object.fromEntries(searchParams)).toEqual({
    by: "page",
    limit: "5",
    "filters[country]": "KR",
    "filters[page]": "/a?b=c",
  })
})

test("sends lists", async () => {
  await run("createProject", "--name", "Shop", "--domains", "a.com", "--domains", "b.com")
  expect(asked[0].body).toEqual({ name: "Shop", domains: ["a.com", "b.com"] })
})

test("explains a mistake without asking the server", async () => {
  for (const args of [["nope"], ["overview"], ["overview", "--project", "x", "--period", "1d"]]) {
    const { error, code, out } = await run(...args)
    expect([code, out]).toEqual([1, ""])
    expect(error).not.toMatch(/\.ts:\d/)
  }
  expect(asked).toEqual([])
})

test("passes on what the server refuses", async () => {
  answer = () =>
    Response.json(
      { defined: false, code: "NOT_FOUND", status: 404, message: 'There is no project "x"' },
      { status: 404 },
    )
  expect(await run("overview", "--project", "x")).toMatchObject({
    code: 1,
    error: 'There is no project "x"\n',
  })
})

test("sends nested values as JSON, and nothing as null", async () => {
  const selection = { did: ["/pricing", "order?plan=pro"], away: 7 }
  await run(
    "saveGroup",
    "--project",
    "x",
    "--name",
    "Gone",
    "--selection",
    JSON.stringify(selection),
  )
  expect(asked[0].body).toEqual({ name: "Gone", selection })
  await run("updateProject", "--project", "x", "--webhook", "null", "--keepDays", "90")
  expect(asked[1].body).toEqual({ webhook: null, keepDays: 90 })
  await run("funnel", "--project", "x", "--steps", "/a", "--steps", "signup")
  expect(asked[2].url.searchParams.getAll("steps[0]")).toEqual(["/a"])
})

test("uploads source maps and takes them out of the folder", async () => {
  const folder = await mkdtemp(join(tmpdir(), "openanalytics-"))
  await Promise.all([
    Bun.write(join(folder, "assets/app-1.js"), "x"),
    Bun.write(join(folder, "assets/app-1.js.map"), "{}"),
    Bun.write(join(folder, "assets/app-1.css.map"), "{}"),
  ])
  answer = () => Response.json({ file: "assets/app-1.js" })
  const { out } = await run("upload", "--project", "x", "--folder", folder, "--version", "1.0")
  expect(out).toBe('{"uploaded":1,"removed":1}\n')
  expect(asked[0].body).toEqual({ file: "assets/app-1.js", version: "1.0", map: "{}" })
  expect((await readdir(join(folder, "assets"))).toSorted()).toEqual(["app-1.css.map", "app-1.js"])
  const again = await run("upload", "--project", "x", "--folder", folder)
  expect(again.error).toStartWith("There are no source maps in")
  await rm(folder, { recursive: true })
})
