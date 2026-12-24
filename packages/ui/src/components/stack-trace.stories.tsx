import preview from "#.storybook/preview"
import { expect } from "storybook/test"

import { Card } from "./card"
import { StackTrace } from "./stack-trace"

const meta = preview.meta({
  title: "Data/StackTrace",
  component: StackTrace,
  args: {
    frames: [
      { function: "request", location: "node_modules/ky/index.js:88", library: true },
      { function: "retry", location: "node_modules/ky/retry.js:31", library: true },
      {
        function: "push",
        location: "src/sync-engine.ts:214",
        code: {
          from: 212,
          line: 214,
          lines: [
            "    const answer = await this.api.sync(changes)",
            "    if (answer.status === 409) {",
            "      throw new SyncConflictError(answer.serverVersion)",
            "    }",
            "",
          ],
        },
      },
      { function: "flushOutbox", location: "src/sync-engine.ts:131" },
      { function: "save", location: "src/item-store.ts:88" },
    ],
  },
  decorators: [
    (Story) => (
      <Card title="Stack" padded>
        <Story />
      </Card>
    ),
  ],
})

export const Default = meta.story({
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("node_modules/ky/index.js:88")).not.toBeVisible()
    await userEvent.click(canvas.getByText("2 library frames"))
    await expect(canvas.getByText("node_modules/ky/index.js:88")).toBeVisible()
    await expect(canvas.getByText(/throw new SyncConflictError/)).toBeVisible()
  },
})

export const NoSourceMap = meta.story({
  args: {
    mapped: false,
    frames: [
      { function: "t", location: "assets/index-B7xk2.js:1:48213" },
      { function: "<img src=x onerror=alert(1)>", location: "assets/index-B7xk2.js:1:9921" },
    ],
  },
})
