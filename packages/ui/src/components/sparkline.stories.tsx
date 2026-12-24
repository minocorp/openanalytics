import preview from "#.storybook/preview"

import { Card } from "./card"
import { Sparkline } from "./sparkline"

const meta = preview.meta({
  title: "Data/Sparkline",
  component: Sparkline,
  args: { label: "Times on each day" },
  decorators: [
    (Story) => (
      <Card padded className="w-fit">
        <Story />
      </Card>
    ),
  ],
})

export const Default = meta.story({
  args: {
    values: [
      0, 0, 1, 0, 3, 2, 0, 5, 8, 4, 2, 0, 0, 1, 0, 0, 12, 30, 22, 14, 9, 8, 6, 2, 0, 1, 0, 3,
    ],
  },
})

export const Nothing = meta.story({ args: { values: Array.from({ length: 7 }, () => 0) } })
