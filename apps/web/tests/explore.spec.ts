import { expect } from "@playwright/test"

import { happenedIn } from "./data.ts"
import { choose, count, home, json, search, test } from "./test.ts"

const DAY = 86_400_000
const recent = happenedIn(28)
const peopleOf = (events: { person: string }[]) => new Set(events.map(({ person }) => person)).size
const saw = (path: string) => (event: { name: string; path: string }) =>
  event.name === "page_view" && event.path === path

test("a trend counts people, times and what a property adds up to", async ({ page }) => {
  await page.goto(`${home}/explore/trend`)
  const legend = page.locator("main ul")
  await expect(legend).toContainText(
    count(peopleOf(recent.filter(({ name }) => name === "page_view"))),
  )
  await choose(page, "Page or event 1", "order_placed")
  const orders = recent.filter(({ name }) => name === "order_placed")
  await expect(legend).toContainText(count(peopleOf(orders)))
  await page.getByRole("combobox", { name: "Count" }).click()
  await page.getByRole("option", { name: "Times" }).click()
  await expect(legend).toContainText(count(orders.length))
  await page.getByRole("combobox", { name: "Count" }).click()
  await page.getByRole("option", { name: "Sum" }).click()
  await choose(page, "Of the property", "amount")
  const sum = orders.reduce((total, { properties }) => total + Number(properties.amount), 0)
  await expect(legend).toContainText(
    sum.toLocaleString("en", { notation: "compact", maximumFractionDigits: 1 }),
  )
  expect(search(page).get("measure")).toBe("sum")
})

test("a funnel counts who went on, and opens who did not", async ({ page }) => {
  const steps = ["/today", "item_created"]
  const made = recent.filter(({ name }) => name === "item_created")
  const opened = recent.filter(saw("/today"))
  const madeBy = Map.groupBy(made, ({ person }) => person)
  const went = peopleOf(
    opened.filter(({ person, at }) =>
      madeBy.get(person)?.some((event) => event.at > at && event.at - at <= 14 * DAY),
    ),
  )
  const started = peopleOf(opened)
  await page.goto(`${home}/explore/funnel`)
  await choose(page, "Step 1", steps[0])
  await choose(page, "Step 2", steps[1])
  await expect(
    page.getByRole("button", { name: `/today ${count(started)} people`, exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: `item_created ${count(went)} people`, exact: true }),
  ).toBeVisible()
  await page.getByRole("button", { name: /Dropped/ }).click()
  const panel = page.getByRole("dialog", { name: `${count(started - went)} people` })
  await expect(panel).toBeVisible()
  await panel.getByRole("link", { name: "Open them on the People page" }).click()
  await expect(page.getByRole("heading", { name: "People", exact: true })).toBeVisible()
  await expect(page.getByText(`${count(started - went)} people`).first()).toBeVisible()
})

test("paths follow the one that is pressed", async ({ page }) => {
  await page.goto(`${home}/explore/paths?action=${encodeURIComponent("/today")}`)
  const seen = recent.filter(saw("/today"))
  await expect(
    page.getByText(`${count(seen.length)} times, by ${count(peopleOf(seen))} people`),
  ).toBeVisible()
  await page
    .getByRole("button", { name: /^\/inbox/ })
    .first()
    .click()
  await expect.poll(() => search(page).get("action")).toBe("/inbox")
})

test("speed shows what three out of four loads were better than", async ({ page }) => {
  await page.goto(`${home}/explore/speed`)
  const loads = recent
    .filter(({ properties }) => properties.metric === "LCP")
    .map(({ properties }) => Number(properties.value))
    .sort((a, b) => a - b)
  const place = (loads.length - 1) * 0.75
  const [low, high] = [loads[Math.floor(place)], loads[Math.ceil(place)]]
  const lcp = (low + (high - low) * (place % 1)) / 1000
  const total = page.getByRole("row").filter({ hasText: "All pages" })
  await expect(total).toContainText(count(loads.length))
  await expect(total).toContainText(`${Math.round(lcp * 100) / 100} s`)
})

test("nonsense in an address leaves a page that works", async ({ page }) => {
  for (const kind of ["trend", "funnel", "retention", "paths", "speed"]) {
    await page.goto(
      `${home}/explore/${kind}?steps=3&actions=${json([1, ""])}&by=shoe&unit=year&within=-4&action=${encodeURIComponent("a?b")}`,
    )
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByText("Couldn't load this")).toHaveCount(0)
  }
  await page.goto(`${home}/explore/nope`)
  await expect(page.getByText("There is nothing here")).toBeVisible()
})
