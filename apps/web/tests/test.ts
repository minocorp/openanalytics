import { expect, type Page, test as base } from "@playwright/test"

export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const complaints: string[] = []
      page.on("pageerror", (error) => complaints.push(String(error)))
      page.on("console", (message) => message.type() === "error" && complaints.push(message.text()))
      await use()
      expect(complaints.filter((text) => !/status of (400|404|500)/.test(text))).toEqual([])
    },
    { auto: true },
  ],
})

export const home = "/p/my-app"
export const search = (page: Page) => new URL(page.url()).searchParams
export const filters = (page: Page) => JSON.parse(search(page).get("filters") ?? "{}")
export const count = (n: number) => n.toLocaleString("en")
export const json = (value: unknown) => encodeURIComponent(JSON.stringify(value))

export async function addAuthenticator(page: Page) {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send("WebAuthn.enable")
  await devtools.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
    },
  })
}

export async function choose(page: Page, name: string, option: string) {
  const picker = page.locator("main").getByRole("combobox", { name: new RegExp(`^${name}(:|$)`) })
  await picker.click()
  await page.locator("input:focus").fill(option)
  await page.getByRole("option", { name: option, exact: true }).click()
  await expect(picker).toContainText(option)
}
