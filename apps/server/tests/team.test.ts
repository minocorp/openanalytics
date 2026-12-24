import { afterAll, expect, test } from "bun:test"

import { permissionsFor } from "../src/access/access.ts"
import { createApp } from "../src/app.ts"
import { apikey, invitations, projects, user } from "../src/db/schema.ts"
import { testClient, testDatabase } from "./setup.ts"

const db = await testDatabase()
await db.insert(user).values([
  { id: "ann", name: "Ann", email: "ann@example.com", role: "admin" },
  { id: "ben", name: "Ben", email: "ben@example.com", role: "viewer" },
])
await db.insert(projects).values({
  id: "one",
  name: "One",
  key: "one",
  domains: [],
  timeZone: "UTC",
  webhook: "https://hook.test",
})
const app = await createApp({ db, url: "http://localhost:3999", port: 0 })
afterAll(() => app.server.stop(true))

const now = () => new Date()
const ann = testClient(db, now, { userId: "ann" })
const ben = testClient(db, now, { userId: "ben", canWrite: false, isAdmin: false })
const refusal = async (run: Promise<unknown>) =>
  ((await run.catch((error: unknown) => error)) as { code?: string }).code

test("a viewer sees everything and changes nothing", async () => {
  expect(await ben.me()).toEqual({ id: "ben", canWrite: false, isAdmin: false })
  const { projects } = await ben.projects()
  expect(projects).toMatchObject([{ id: "one", webhook: null }])
  const attempts = [
    ben.createProject({ name: "x" }),
    ben.updateProject({ project: "one", name: "x" }),
    ben.deleteProject({ project: "one" }),
    ben.deletePerson({ project: "one", person: "x" }),
    ben.members(),
    ben.invite({ role: "admin" }),
    ben.updateMember({ id: "ben", role: "admin" }),
    ben.removeMember({ id: "ann" }),
    ben.createToken({ name: "x", permission: "write", project: null }),
  ]
  expect(new Set(await Promise.all(attempts.map(refusal)))).toEqual(new Set(["FORBIDDEN"]))
})

test("a token can never do more than its owner", async () => {
  const { key } = await app.auth.api.createApiKey({
    body: { userId: "ann", name: "x", permissions: permissionsFor("write", null) },
  })
  const rename = async () =>
    (
      await fetch(new URL("/api/projects/one", app.server.url), {
        method: "PATCH",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({ name: "Renamed" }),
      })
    ).status
  expect(await rename()).toBe(200)
  await ann.updateMember({ id: "ben", role: "admin" })
  await ann.updateMember({ id: "ann", role: "viewer" })
  expect(await rename()).toBe(403)
  await ann.updateMember({ id: "ann", role: "admin" })
  await ann.updateMember({ id: "ben", role: "viewer" })
})

test("the team always keeps an administrator", async () => {
  expect(await refusal(ann.updateMember({ id: "ann", role: "viewer" }))).toBe("CONFLICT")
  expect(await refusal(ann.removeMember({ id: "ann" }))).toBe("CONFLICT")
  await ann.updateMember({ id: "ben", role: "admin" })
  const both = await Promise.all([
    refusal(ann.updateMember({ id: "ann", role: "viewer" })),
    refusal(ann.updateMember({ id: "ben", role: "viewer" })),
  ])
  expect(both.filter((code) => code === "CONFLICT")).toHaveLength(1)
  await db.update(user).set({ role: "admin" })
})

test("removing someone ends their tokens", async () => {
  await app.auth.api.createApiKey({
    body: { userId: "ben", name: "x", permissions: permissionsFor("read", null) },
  })
  await ann.removeMember({ id: "ben" })
  expect((await db.select().from(apikey)).map(({ referenceId }) => referenceId)).toEqual(["ann"])
})

test("an invitation can be made, seen and taken back", async () => {
  const { link } = await ann.invite({ role: "viewer" })
  expect(link).toMatch(/\/login\?invite=[0-9a-f]{32}$/)
  const { invitations: open } = await ann.members()
  expect(open).toMatchObject([{ role: "viewer" }])
  expect(JSON.stringify(open)).not.toContain(link.split("=")[1])
  const code = link.split("=")[1]
  const begin = (invitation: string) => {
    const context = JSON.stringify({ code: invitation, name: "Cat", email: "cat@example.com" })
    return fetch(
      new URL(
        `/api/auth/passkey/generate-register-options?context=${encodeURIComponent(context)}`,
        app.server.url,
      ),
    )
  }
  expect((await begin(code)).status).toBe(200)
  expect((await begin("wrong")).status).toBe(403)
  await ann.cancelInvitation({ id: open[0].id })
  expect((await begin(code)).status).toBe(403)
  await db.insert(invitations).values({
    id: "old",
    code: "old",
    role: "viewer",
    createdBy: "ann",
    expiresAt: new Date(Date.now() - 1000),
  })
  expect((await begin("old")).status).toBe(403)
})
