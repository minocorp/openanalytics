import { expect } from "@playwright/test"

import { happenedIn, issues } from "./data.ts"
import { count, home, json, test } from "./test.ts"

const hits = happenedIn(28).filter(({ issue }) => issue === "items")
const people = new Set(hits.map(({ person }) => person)).size

test("the list counts the times and the people of each error", async ({ page }) => {
  await page.goto(`${home}/errors`)
  const row = page.getByRole("row").filter({ hasText: issues.items.message })
  await expect(row.getByRole("cell", { name: count(hits.length), exact: true })).toBeVisible()
  await expect(row.getByRole("button", { name: `${count(people)} people` })).toBeVisible()
  await expect(row).toContainText("src/items/item-store.ts:42")
  await expect(page.getByText(issues.quota.message)).toHaveCount(0)
  await page.getByRole("tab", { name: "Resolved" }).click()
  await expect(page.getByText(issues.quota.message)).toBeVisible()
})

test("an error shows its line, what came before and who it hit", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto(`${home}/errors`)
  await page.getByRole("link", { name: "TypeError" }).click()
  await expect(page.getByText("return items.at(-1).id")).toBeVisible()
  await expect(page.getByText("Before it happened")).toBeVisible()
  await page.getByRole("button", { name: "Copy for an agent" }).click()
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible()
  const report = await page.evaluate(() => navigator.clipboard.readText())
  expect(report).toContain("src/items/item-store.ts:42")
  expect(report).toContain("return items.at(-1).id")
  await page
    .locator("dl")
    .getByRole("button", { name: `${count(people)} people` })
    .click()
  await expect(page.getByRole("dialog")).toContainText(`${count(people)} people`)
})

test("filters narrow an error to the visits they match", async ({ page }) => {
  await page.goto(`${home}/errors/1?filters=${json({ browser: "Chrome" })}`)
  const chrome = hits.filter(({ browser }) => browser === "Chrome")
  const size = new Set(chrome.map(({ person }) => person)).size
  await expect(
    page.locator("dl").getByRole("button", { name: `${count(size)} people` }),
  ).toBeVisible()
})

test("an error is resolved, opened again and ignored", async ({ page }) => {
  await page.goto(`${home}/errors/3`)
  await page.getByRole("button", { name: "Resolve" }).click()
  await page.getByRole("menuitem", { name: "In 2.4.0" }).click()
  await expect(page.getByText("Resolved in 2.4.0")).toBeVisible()
  await page.getByRole("button", { name: "Open again" }).click()
  await expect(page.getByText("Resolved in 2.4.0")).toHaveCount(0)
  await page.getByRole("button", { name: "Ignore", exact: true }).click()
  await expect(page.getByText("Ignored")).toBeVisible()
  await page.getByRole("button", { name: "Open again" }).click()
  await expect(page.getByRole("button", { name: "Ignore", exact: true })).toBeVisible()
})

test("an error that is not there says so", async ({ page }) => {
  for (const error of ["999", "nonsense"]) {
    await page.goto(`${home}/errors/${error}`)
    await expect(page.getByText("There is nothing here")).toBeVisible()
  }
})
