import preview from "#.storybook/preview"
import { expect, fn } from "storybook/test"

import { Card } from "./card"
import { Funnel } from "./funnel"

const meta = preview.meta({
  title: "Data/Funnel",
  component: Funnel,
  args: {
    steps: ["signed_in", "checkout_started", "subscription_upgraded"],
    series: [{ name: "Everyone", counts: [1455, 296, 183], seconds: [null, 94, 4210] }],
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <Card>
        <Story />
      </Card>
    ),
  ],
})

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("62%")).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "checkout_started Dropped 1,159 people" }),
    )
    await expect(args.onSelect).toHaveBeenCalledWith({ step: 1, series: 0, who: "dropped" })
  },
})

export const Split = meta.story({
  args: {
    series: [
      { name: "Web", counts: [607, 139, 88] },
      { name: "iOS", counts: [469, 75, 39] },
      { name: "macOS", counts: [211, 50, 35] },
      { name: "Android", counts: [168, 32, 21] },
      { name: "Other", counts: [12, 3, 1], rest: true },
    ],
  },
})

export const NobodyLeft = meta.story({
  args: { series: [{ name: "Everyone", counts: [12, 0, 0] }] },
})
export const Korean = meta.story({ globals: { locale: "ko" } })
