import AxeBuilder from "@axe-core/playwright"
import { expect, type Page } from "@playwright/test"

import { home, json, test } from "./test.ts"

const funnel = { steps: ["/today", "item_created", "order_placed"] }
const person = "/p/first-day/people"
const addresses = {
  projects: "/",
  settings: "/settings",
  overview: home,
  "a list of people": `${home}?who={}&filters=${json({ os: "iOS", country: "KR" })}`,
  errors: `${home}/errors`,
  "resolved errors": `${home}/errors?status=resolved`,
  "a mapped error": `${home}/errors/1`,
  "an unmapped error": `${home}/errors/2`,
  "an error with a long name": `${home}/errors/3`,
  people: `${home}/people?did=${json(funnel.steps)}&stopped=true&properties=${json({ plan: "pro" })}`,
  "a few people": person,
  events: `${home}/events`,
  "event names": `${home}/events?view=names`,
  trend: `${home}/explore/trend?by=browser&actions=${json(["order_placed"])}&measure=sum&property=amount`,
  funnel: `${home}/explore/funnel?steps=${json(funnel.steps)}`,
  "a split funnel": `${home}/explore/funnel?by=os&steps=${json(funnel.steps)}`,
  retention: `${home}/explore/retention?period=84d`,
  paths: `${home}/explore/paths`,
  "long paths": "/p/many-pages/explore/paths",
  speed: `${home}/explore/speed`,
  "project settings": `${home}/settings`,
  "a project without events": "/p/landing-page",
  "errors without events": "/p/landing-page/errors",
  "people without events": "/p/landing-page/people",
  "events without events": "/p/landing-page/events",
  "retention without events": "/p/landing-page/explore/retention",
  "the first day": "/p/first-day",
  "many long values": "/p/many-pages",
}
const fits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test("a laptop shows every column of a table", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  for (const address of [
    addresses.errors,
    addresses.people,
    `${home}/people`,
    addresses.events,
    addresses.speed,
  ]) {
    await page.goto(address)
    await page.locator("main table").waitFor()
    for (const width of [1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 })
      const cut = () =>
        page
          .locator("main table")
          .evaluate((table) => table.scrollWidth - table.parentElement!.clientWidth)
      await expect.poll(cut, `${address} at ${width}px`).toBeLessThanOrEqual(0)
    }
  }
})

for (const [name, address] of Object.entries(addresses)) {
  test(`${name} fits every width`, async ({ page }) => {
    await page.goto(address)
    await page.waitForLoadState("networkidle")
    await expect(page.getByText(/Couldn't load this|There is nothing here/)).toHaveCount(0)
    for (const width of [320, 390, 600, 768, 1024, 1280, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => fits(page), `${width}px`).toBe(0)
    }
  })

  for (const colorScheme of ["light", "dark"] as const)
    for (const width of [1280, 390])
      test(`${name} is accessible at ${width}px, ${colorScheme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme })
        await page.setViewportSize({ width, height: 900 })
        await page.goto(address)
        await page.waitForLoadState("networkidle")
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])).toEqual([])
      })
}
