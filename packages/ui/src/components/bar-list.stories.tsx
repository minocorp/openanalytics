import preview from "#.storybook/preview"
import { expect, fn } from "storybook/test"

import { BarList } from "./bar-list"
import { Card } from "./card"

const pages: [string, number, number][] = [
  ["/today", 1890, 0.984],
  ["/calendar", 1695, 0.989],
  ["/inbox", 1558, 0.987],
  ["/notes/:id", 1524, 0.902],
  ["/search", 1070, 0.991],
  ["/settings", 823, 0.965],
  ["/", 731, 0.988],
  ["/pricing", 402, 0.99],
  ["/docs/getting-started/install-the-sdk-in-a-server-rendered-app", 12, 0.917],
]

const meta = preview.meta({
  title: "Data/BarList",
  component: BarList,
  args: {
    items: pages.map(([label, value, rate]) => ({
      label,
      value,
      rate,
      smallSample: value < 30,
      worse: label === "/notes/:id",
    })),
    total: 2351,
    columns: ["Visitors", "Error-free sessions"],
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <Card title="Pages" className="max-w-xl">
        <Story />
      </Card>
    ),
  ],
})

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /calendar/ }))
    await expect(args.onSelect).toHaveBeenCalledWith("/calendar")
    await expect(
      canvas.getByRole("button", {
        name: "/notes/:id Visitors 1,524 Error-free sessions 90.2% clearly worse than the rest",
      }),
    ).toBeVisible()
    await expect(canvas.queryByText("/pricing")).toBeNull()
    await userEvent.click(canvas.getByRole("button", { name: "Show all 9" }))
    await expect(canvas.getByText("/pricing")).toBeVisible()
    await expect(canvas.getByText("Small sample")).toBeVisible()
    await expect(canvas.queryByText("91.7%")).toBeNull()
  },
})

export const LongLabels = meta.story({ args: { limit: 9, className: "max-w-72" } })

export const MoreThanListed = meta.story({
  args: { groups: 4321 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show the top 9 of 4,321" }))
    await expect(canvas.getByText("Top 9 of 4,321")).toBeVisible()
  },
})
