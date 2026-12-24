import { expect, type Page } from "@playwright/test"

import { dayOf, releases, sessionsOf, TODAY } from "./data.ts"
import { filters, home, search, test } from "./test.ts"

const metric = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}`) })

test("the numbers match the visits they are counted from", async ({ page }) => {
  await page.goto(home)
  const recent = sessionsOf["my-app"].filter((s) => dayOf(s.start) > TODAY - 28)
  const people = new Set(recent.map((s) => s.person)).size.toLocaleString("en")
  await expect(metric(page, "Visitors")).toContainText(people)
  await expect(metric(page, "Sessions")).toContainText(recent.length.toLocaleString("en"))
  const errorFree = recent.filter((s) => !s.failed).length / recent.length
  const percent = errorFree.toLocaleString("en", { style: "percent", maximumFractionDigits: 1 })
  await expect(metric(page, "Error-free sessions")).toContainText(percent)
  await expect(page.getByRole("button", { name: `${people} people` })).toBeVisible()
  await expect(page.getByText(`${releases.at(-1)!.version} released`)).toBeVisible()
})

test("pressing a row filters every number, and the filter can be removed", async ({ page }) => {
  await page.goto(home)
  await page.getByRole("button", { name: /^Safari/ }).click()
  const safari = new Set(
    sessionsOf["my-app"]
      .filter((s) => dayOf(s.start) > TODAY - 28 && s.browser === "Safari")
      .map((s) => s.person),
  ).size.toLocaleString("en")
  await expect(metric(page, "Visitors")).toContainText(safari)
  await expect(page.getByRole("button", { name: `${safari} people` })).toBeVisible()
  expect(filters(page)).toEqual({ browser: "Safari" })
  await page.getByRole("button", { name: "Remove filter Safari" }).click()
  await expect(metric(page, "Visitors")).not.toContainText(safari)
  expect(filters(page)).toEqual({})
})

test("a value that is translated on screen filters by what is stored", async ({ page }) => {
  await page.goto(home)
  await page.getByRole("button", { name: /^South Korea/ }).click()
  await expect.poll(() => filters(page)).toEqual({ country: "KR" })
  await page.getByRole("button", { name: /^Direct/ }).click()
  await expect.poll(() => filters(page)).toEqual({ country: "KR", source: "" })
  await expect(page.getByRole("button", { name: "Remove filter Direct" })).toBeVisible()
})

test("a filter can be added from the bar", async ({ page }) => {
  await page.goto(home)
  await page.getByRole("button", { name: "Filter", exact: true }).click()
  await page.getByRole("combobox", { name: "Property" }).click()
  await page.getByRole("option", { name: "Device" }).click()
  await page.getByRole("combobox", { name: "Value" }).click()
  await page.getByRole("option", { name: "Tablet" }).click()
  await expect(page.getByRole("button", { name: "Remove filter Tablet" })).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("filters follow to other pages, an open list of people does not", async ({ page }) => {
  await page.goto(`${home}/errors?period=7d&filters=${JSON.stringify({ os: "iOS" })}`)
  const bar = page.getByRole("region", { name: "Filters" })
  await bar.getByRole("button", { name: /people$/ }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(new URL(page.url()).pathname).toBe(`${home}/errors`)
  await page.goBack()
  await expect(page.getByRole("dialog")).toBeHidden()
  await page.goForward()
  await expect(page.getByRole("dialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByRole("link", { name: "Overview" }).click()
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  expect(filters(page)).toEqual({ os: "iOS" })
  expect(search(page).get("period")).toBe("7d")
  expect(search(page).has("who")).toBe(false)
})

test("the chosen number is in the address", async ({ page }) => {
  await page.goto(home)
  await metric(page, "Bounce rate").click()
  await page.reload()
  await expect(metric(page, "Bounce rate")).toHaveAttribute("aria-pressed", "true")
})

test("errors are always under the chosen number, on the same days", async ({ page }) => {
  await page.goto(home)
  const legends = page.locator("main ul")
  await expect(legends.nth(0)).toContainText("Visitors")
  await expect(legends.nth(1)).toContainText("Error-free sessions")
  await metric(page, "Sessions").click()
  await expect(legends.nth(0)).toContainText("Sessions")
  await expect(legends.nth(1)).toContainText("Error-free sessions")
  await metric(page, "Error-free sessions").click()
  await expect(legends.nth(0)).toContainText("Error-free sessions")
  await expect(legends.nth(1)).toContainText("Visitors")
})

test("the lists follow the chosen number, with errors beside every count", async ({ page }) => {
  await page.goto(home)
  const safari = page.getByRole("button", { name: /^Safari/ })
  await expect(safari).toHaveAccessibleName(/Visitors [\d,]+ Error-free sessions/)
  await metric(page, "Sessions").click()
  await expect(safari).toHaveAccessibleName(/Sessions [\d,]+ Error-free sessions/)
  await metric(page, "Bounce rate").click()
  await expect(safari).toHaveAccessibleName(/Visitors [\d,]+ Bounce rate/)
})

test("points at where errors gather and at nothing else", async ({ page }) => {
  await page.goto(home)
  const worse = page.getByRole("button", { name: /clearly worse than the rest/ })
  await expect(page.getByRole("button", { name: /^Chrome/ })).toBeVisible()
  await expect(worse).toHaveCount(1)
  await expect(worse).toHaveAccessibleName(/^Safari/)
  await page.getByRole("tab", { name: "Versions" }).click()
  await expect(worse).toHaveAccessibleName(/^2\.4\.0/)
  await page.getByRole("tab", { name: "Browsers" }).click()
  await page.getByRole("button", { name: /^Safari .*worse/ }).click()
  await expect(page.getByRole("button", { name: "Remove filter Safari" })).toBeVisible()
  await expect(page.getByRole("button", { name: /^Safari .*worse/ })).toHaveCount(0)
})

test("does not show a rate for a handful of people", async ({ page }) => {
  await page.goto(`${home}?period=7d&filters=${JSON.stringify({ os: "Linux", country: "US" })}`)
  await expect(page.getByText("Small sample").first()).toBeVisible()
})

test("the filters stay in sight, and never cover what has the focus", async ({ page }) => {
  await page.goto(home)
  const bar = page.getByRole("region", { name: "Filters" })
  const period = bar.getByRole("combobox", { name: "Period" })
  await page.getByRole("button", { name: /^Samsung Internet/ }).focus()
  await expect(period).toBeInViewport()
  const bottom = (await period.boundingBox())!.y + (await period.boundingBox())!.height
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Shift+Tab")
    const box = await page.locator("main :focus").boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(bottom)
  }
})

test("every page is in the menu, and a phone shows which one is open", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(home)
  const menu = page.getByRole("navigation", { name: "Pages" })
  await expect(menu.getByRole("link")).toHaveCount(10)
  await expect(menu.getByRole("group", { name: "Explore" }).getByRole("link")).toHaveCount(5)
  await page.goto(`${home}/explore/paths`)
  await expect(menu.getByRole("link", { name: "Paths" })).toHaveAttribute("aria-current", "page")
  await expect(menu.getByRole("link", { name: "Paths" })).toBeInViewport({ ratio: 1 })
})

test("an address with nonsense in it still opens", async ({ page }) => {
  await page.goto(
    `${home}?period=5y&metric=x&who=me&filters=${JSON.stringify({ nope: "1", os: 3 })}`,
  )
  await expect(metric(page, "Visitors")).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByRole("button", { name: /^Remove filter/ })).toHaveCount(0)
})

test("another project starts without the last one's filters", async ({ page }) => {
  await page.goto(`${home}?filters=${JSON.stringify({ os: "iOS" })}`)
  await page.getByRole("combobox", { name: "Project" }).click()
  await page.getByRole("option", { name: "Website" }).click()
  await expect(page).toHaveURL(/\/p\/website/)
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  expect(filters(page)).toEqual({})
})

test("copies the numbers with what they mean", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto(`${home}?filters=${JSON.stringify({ browser: "Safari" })}`)
  await page.getByRole("button", { name: "Copy for an agent" }).click()
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).toContain("Asia/Seoul")
  expect(text).toContain('Filters: {"browser":"Safari"}')
  expect(text).toMatch(/\| error_free_sessions \| \d+\.\d% \| \d+\.\d% \|/)
})

test("says so when the server fails, and recovers", async ({ page }) => {
  await page.route("**/overview?*", (route) => route.fulfill({ status: 500, body: "{}" }))
  await page.goto(home)
  await expect(page.getByText("Couldn't load this")).toBeVisible({ timeout: 10_000 })
  await page.unroute("**/overview?*")
  await page.getByRole("button", { name: "Try again" }).click()
  await expect(metric(page, "Visitors")).toBeVisible()
})

test("explains an empty project, no matches and an unknown project", async ({ page }) => {
  await page.goto("/p/landing-page")
  await expect(page.getByText("Waiting for the first event")).toBeVisible()
  await page.goto(`${home}?filters=${JSON.stringify({ os: "BeOS" })}`)
  await expect(page.getByText("Nobody matches these filters")).toBeVisible()
  await page.goto("/p/nope")
  await expect(page.getByText("There is no project here")).toBeVisible()
})

test("remembers the language", async ({ page }) => {
  await page.goto(home)
  await page.getByRole("button", { name: "Display" }).click()
  await page.getByRole("combobox", { name: "Language" }).click()
  await page.getByRole("option", { name: "한국어" }).click()
  await page.reload()
  await expect(page.getByRole("heading", { name: "개요" })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("lang", "ko")
})

test("the first day shows its few visits, and calls nothing a trend", async ({ page }) => {
  await page.goto("/p/first-day")
  await expect(metric(page, "Visitors")).toContainText("3")
  await expect(metric(page, "Visitors")).not.toContainText("comparison")
  await expect(page.locator("main circle[r='2.5']")).toHaveCount(1)
})

test("thousands of long values are listed up to a limit that is told", async ({ page }) => {
  await page.goto("/p/many-pages")
  await page.getByRole("button", { name: "Show the top 100 of 3,000" }).click()
  await expect(page.getByText("Top 100 of 3,000")).toBeVisible()
  await expect(metric(page, "Time per session")).toContainText("h")
})
