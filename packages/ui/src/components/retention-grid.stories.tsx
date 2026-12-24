import preview from "#.storybook/preview"
import { expect } from "storybook/test"

import { Card } from "./card"
import { RetentionGrid } from "./retention-grid"

const meta = preview.meta({
  title: "Data/RetentionGrid",
  component: RetentionGrid,
  args: {
    unit: "week",
    cohorts: [
      { label: "Nov 25", size: 315, returned: [170, 110, 57] },
      { label: "Dec 2", size: 350, returned: [207, 109, null] },
      { label: "Dec 9", size: 399, returned: [247, null] },
      { label: "Dec 16", size: 412, returned: [null] },
    ],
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "18%" })).toHaveClass("bg-heat-1")
    await expect(canvas.getByRole("cell", { name: "54%" })).toHaveClass("bg-heat-3")
    await expect(canvas.getAllByText("In progress")).toHaveLength(3)
  },
})

export const Daily = meta.story({
  args: {
    unit: "day",
    cohorts: [
      { label: "Dec 14", size: 42, returned: [11, 6, null] },
      { label: "Dec 15", size: 0, returned: [0, null] },
      { label: "Dec 16", size: 38, returned: [null] },
    ],
  },
})

export const Korean = meta.story({ globals: { locale: "ko" } })
