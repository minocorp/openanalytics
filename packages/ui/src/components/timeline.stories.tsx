import preview from "#.storybook/preview"
import { expect } from "storybook/test"

import { Card } from "./card"
import { Timeline } from "./timeline"

const meta = preview.meta({
  title: "Data/Timeline",
  component: Timeline,
  decorators: [
    (Story) => (
      <Card padded className="max-w-md">
        <Story />
      </Card>
    ),
  ],
})

export const Default = meta.story({
  args: {
    items: [
      { time: "19:46:01", kind: "event", name: "signed_in" },
      { time: "19:46:40", kind: "page", name: "/today" },
      {
        time: "19:47:12",
        kind: "event",
        name: "checkout_started",
        detail: "proMonthly",
        properties: [
          ["plan", "proMonthly"],
          ["amount", "12000"],
        ],
      },
      {
        time: "19:48:47",
        kind: "error",
        name: "SyncConflictError",
        detail: "Server version is newer (409)",
      },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("12000")).not.toBeVisible()
    await userEvent.click(canvas.getByText("checkout_started"))
    await expect(canvas.getByText("12000")).toBeVisible()
  },
})
