import { expect } from "@playwright/test"

import { dayOf, happenedIn, sessionsOf, TODAY } from "./data.ts"
import { choose, count, home, json, search, test } from "./test.ts"

test("people are found by what they did and a property, and saved as a group", async ({ page }) => {
  await page.goto(`${home}/people`)
  const everyone = sessionsOf["my-app"].filter(({ start }) => dayOf(start) > TODAY - 28)
  const heading = page.getByRole("heading", { name: "People", exact: true }).locator("..")
  await expect(heading).toContainText(
    `${count(new Set(everyone.map(({ person }) => person)).size)} people`,
  )

  await choose(page, "Choose a page or event", "order_placed")
  const did = new Set(
    happenedIn(28)
      .filter(({ name }) => name === "order_placed")
      .map(({ person }) => person),
  )
  await expect(heading).toContainText(`${count(did.size)} people`)

  await page.getByRole("button", { name: "Add a property" }).click()
  await page.getByLabel("Name").fill("plan")
  await page.getByLabel("Value").fill("pro")
  await page.getByRole("button", { name: "Add", exact: true }).last().click()
  const pro = [...did].filter((person) => person.charCodeAt(2) % 3 === 0)
  await expect(heading).toContainText(`${count(pro.length)} people`)

  await page.getByRole("button", { name: "Save as a group" }).click()
  await page.getByLabel("Name").fill("Buyers on pro")
  await page.getByRole("button", { name: "Save group" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await page.goto(`${home}/events`)
  await page.getByRole("button", { name: "Filter", exact: true }).click()
  await page.getByRole("combobox", { name: "Property" }).click()
  await page.getByRole("option", { name: "Group" }).click()
  await page.getByRole("combobox", { name: "Value" }).click()
  await page.getByRole("option", { name: "Buyers on pro" }).click()
  await expect(page.getByRole("button", { name: "Remove filter Buyers on pro" })).toBeVisible()
  await expect(page.getByRole("button", { name: `${count(pro.length)} people` })).toBeVisible()

  await page.goto(`${home}/people`)
  await page.getByRole("button", { name: "Groups" }).click()
  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("dialog").last().getByRole("button", { name: "Delete" }).click()
  await expect(page.getByRole("button", { name: "Groups" })).toHaveCount(0)
})

test("a person shows every session, step by step", async ({ page }) => {
  const own = sessionsOf["my-app"].filter(({ person }) => person === "u_ulsst1")
  await page.goto(`${home}?who=${json({ did: ["order_placed"] })}&period=7d`)
  await page.getByRole("dialog").getByRole("link").nth(1).click()
  await expect(page).toHaveURL(/\/people\/u_/)
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.goto(`${home}/people/u_ulsst1`)
  await expect(page.getByRole("listitem").filter({ hasText: "TypeError" })).toBeVisible()
  await expect(page.getByText("/calendar").first()).toBeVisible()
  await expect(page.locator("dl").first()).toContainText(`Sessions${own.length}`)
  await page.getByRole("link", { name: "TypeError" }).click()
  await expect(page).toHaveURL(/\/errors\/1/)
})

test("a person can be deleted", async ({ page }) => {
  const [{ person }] = sessionsOf.website
  await page.goto(`/p/website/people/${person}`)
  await page.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click()
  await expect(page).toHaveURL(/\/p\/website\/people\?/)
})

test("events are listed, narrowed and described", async ({ page }) => {
  await page.goto(`${home}/events`)
  await expect(page.getByRole("row")).toHaveCount(51)
  await page.getByRole("button", { name: "Show earlier events" }).click()
  await expect(page.getByRole("row")).toHaveCount(101)
  await page.getByRole("combobox", { name: "Event" }).click()
  await page.getByRole("combobox", { name: "Search" }).fill("click?text=Buy")
  await page.getByRole("option", { name: /click\?text=Buy$/ }).click()
  await expect(page.getByRole("row").nth(1)).toContainText("click Buy")
  expect(search(page).get("action")).toBe("click?text=Buy")
  await expect(page.getByRole("cell", { name: /Learn more/ })).toHaveCount(0)

  await page.getByRole("tab", { name: "What they mean" }).click()
  const item = page.getByRole("listitem").filter({ hasText: "checkout_started" })
  await item.getByRole("button", { name: "Describe" }).click()
  await page.getByLabel("Meaning").fill("Opened the payment page")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(item).toContainText("Opened the payment page")
})
