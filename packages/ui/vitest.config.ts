import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    projects: [
      { test: { name: "node", include: ["src/**/*.test.ts"] } },
      ...["light", "dark"].map((theme) => ({
        plugins: [
          storybookTest({
            configDir: `${import.meta.dirname}/.storybook`,
            storybookUrl: "http://localhost:6007",
          }),
        ],
        define: { __THEME__: JSON.stringify(theme) },
        test: {
          name: theme,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" as const }],
          },
        },
      })),
    ],
  },
})
