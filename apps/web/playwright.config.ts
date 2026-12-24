import { defineConfig } from "@playwright/test"

const chrome =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  reporter: "list",
  timeout: 20_000,
  use: {
    baseURL: "http://localhost:5180",
    viewport: { width: 1280, height: 900 },
    launchOptions: {
      args: [
        "--host-resolver-rules=MAP *.test 127.0.0.1",
        `--user-agent=${chrome}`,
        "--disable-blink-features=AutomationControlled",
      ],
    },
  },
  projects: [
    { name: "account", testMatch: "account.setup.ts" },
    {
      name: "web",
      dependencies: ["account"],
      use: { storageState: "test-results/account.json" },
    },
  ],
  webServer: {
    command: "vite build && bun tests/server.ts",
    wait: { stdout: /invite=(?<SETUP_CODE>\w+)/ },
  },
})
