import { expect } from "@playwright/test"

import { addAuthenticator, test } from "./test.ts"

test("a new project counts the visits of a real site", async ({ page, context }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "New project" }).click()
  await page.getByLabel("Name").fill("Shop")
  await page.getByLabel("Address of the site").fill("not an address")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page.getByText("Write an address like example.com")).toBeVisible()
  await page.getByLabel("Address of the site").fill("https://www.shop.test/")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL(/\/p\/shop/)
  await expect(page.getByText("Waiting for the first event")).toBeVisible()
  const snippet = await page.locator("main code").innerText()
  expect(snippet).toContain('src="http://localhost:5180/oa.js"')

  const site = await context.newPage()
  const open = (host: string, path = "/") =>
    site.goto(`http://${host}:5181${path}?utm_source=letter&snippet=${encodeURIComponent(snippet)}`)
  const sent = () => site.waitForResponse((response) => response.url().endsWith("/e"))
  const leave = () => site.goto("about:blank")

  const first = sent()
  await open("localhost")
  expect((await first).status()).toBe(200)
  await expect(page.getByText("from a development address")).toBeVisible()

  const refused = sent()
  await open("other.test")
  expect((await refused).status()).toBe(403)

  await open("shop.test")
  await site.getByRole("button", { name: "Buy" }).click()
  await site.getByRole("button", { name: "Cart" }).click()
  await site.evaluate(() => {
    const { openanalytics } = window as unknown as {
      openanalytics: Record<string, (...args: unknown[]) => void>
    }
    openanalytics.identify("customer-1", { plan: "pro" })
    openanalytics.track("order_placed", { total: 12 })
  })
  await site.getByRole("button", { name: "Break" }).click()
  await leave()

  const number = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) })
  await expect(number("Visitors")).toContainText("1", { timeout: 10_000 })
  await expect(number("Active users")).toContainText("1")
  await expect(number("Sessions")).toContainText("1")
  await expect(number("Error-free sessions")).toContainText("0%")
  await expect(page.getByRole("button", { name: /^\/cart/ })).toBeVisible()
  await expect(page.getByRole("button", { name: /^letter/ })).toBeVisible()
  await page.getByRole("button", { name: "1 person" }).click()
  await expect(page.getByRole("dialog")).toContainText("customer-1")
})

test("a token reads what it may until it is revoked", async ({ page, playwright }) => {
  await page.goto("/settings")
  await page.getByRole("button", { name: "New token" }).click()
  await page.getByLabel("Name").fill("Website agent")
  await page.getByRole("combobox", { name: "Project" }).click()
  await page.getByRole("option", { name: "Website" }).click()
  await page.getByRole("button", { name: "Create token" }).click()
  const token = await page.getByRole("dialog").locator("code").first().innerText()
  await expect(page.getByRole("dialog").locator("code").last()).toContainText(token)
  await page.getByRole("button", { name: "Close" }).click()

  const agent = await playwright.request.newContext({
    baseURL: "http://localhost:5180",
    extraHTTPHeaders: { authorization: `Bearer ${token}` },
    storageState: { cookies: [], origins: [] },
  })
  const status = async (project: string) =>
    (await agent.get(`/api/projects/${project}/overview`)).status()
  expect(await status("website")).toBe(200)
  expect(await status("my-app")).toBe(404)

  await page
    .getByRole("listitem")
    .filter({ hasText: "Website agent" })
    .getByRole("button", { name: "Revoke" })
    .click()
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click()
  await expect(page.getByText("Website agent")).toHaveCount(0)
  expect(await status("website")).toBe(401)
})

test("someone invited to look sees everything and changes nothing", async ({ page, browser }) => {
  await page.goto("/settings")
  await page.getByRole("button", { name: "Invite" }).click()
  await page.getByRole("button", { name: "Create link" }).click()
  const link = await page.getByRole("dialog").locator("code").innerText()
  await page.getByRole("button", { name: "Close" }).click()
  await expect(page.getByText("Invitation, viewer")).toBeVisible()

  const theirs = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const viewer = await theirs.newPage()
  await addAuthenticator(viewer)
  await viewer.goto(link)
  await viewer.getByLabel("Name").fill("Viewer")
  await viewer.getByLabel("Email").fill("viewer@example.com")
  await viewer.getByRole("button", { name: "Create a passkey" }).click()
  await expect(viewer.getByRole("heading", { name: "Projects" })).toBeVisible()
  await expect(viewer.getByRole("link", { name: "My app" })).toBeVisible()
  await expect(viewer.getByRole("button", { name: "New project" })).toHaveCount(0)
  await viewer.goto("/p/my-app/errors/2")
  await expect(viewer.getByRole("heading", { name: "SyncConflictError" })).toBeVisible()
  await expect(viewer.getByRole("button", { name: "Copy for an agent" })).toBeVisible()
  await expect(viewer.getByRole("button", { name: "Resolve" })).toHaveCount(0)
  await viewer.goto("/settings")
  await expect(viewer.getByRole("button", { name: "New token" })).toBeVisible()
  await expect(viewer.getByRole("button", { name: "Invite" })).toHaveCount(0)

  await page.reload()
  const member = page.getByRole("listitem").filter({ hasText: "viewer@example.com" })
  await member.getByRole("button", { name: "Remove" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click()
  await expect(member).toHaveCount(0)
  await viewer.goto("/")
  await expect(viewer.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await theirs.close()
})
