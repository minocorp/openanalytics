import { expect, test } from "@playwright/test"

import { addAuthenticator } from "./test.ts"

test("the first account is made with a passkey, and the passkey signs in", async ({ page }) => {
  await addAuthenticator(page)

  await page.goto("/p/my-app")
  await expect(page.getByText("This server has no account yet")).toBeVisible()

  const create = async (code: string) => {
    await page.goto(`/login?invite=${code}`)
    await page.getByLabel("Name").fill("Tester")
    await page.getByLabel("Email").fill("tester@example.com")
    await page.getByRole("button", { name: "Create a passkey" }).click()
  }
  await create("wrong")
  await expect(page.getByRole("alert")).toContainText("The account was not created")
  await create(process.env.SETUP_CODE!)
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible()

  await page.goto("/settings")
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await page.goto("/p/my-app?metric=sessions")
  await page.getByRole("button", { name: "Sign in with a passkey" }).click()
  await expect(page).toHaveURL(/\/p\/my-app.*metric=sessions/)
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
  await page.context().storageState({ path: "test-results/account.json" })
})
