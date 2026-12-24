import preview from "#.storybook/preview"
import { useState } from "react"
import { expect, fn } from "storybook/test"

import { type Metric, Metrics } from "./metrics"

const items: Metric[] = [
  { id: "visitors", label: "Visitors", value: 2351, before: 962 },
  { id: "paid", label: "Subscriptions", value: 294, before: 130 },
  { id: "healthy", label: "Error-free sessions", value: 0.915, before: 0.964, format: "percent" },
  {
    id: "bounce",
    label: "Bounce rate",
    value: 0.41,
    before: 0.44,
    format: "percent",
    lowerIsBetter: true,
  },
  { id: "time", label: "Time on site", value: 125, before: null, format: "duration" },
]

const meta = preview.meta({
  title: "Data/Metrics",
  component: Metrics,
  args: { items, selected: "visitors", onSelect: fn() },
  render: function Render(args) {
    const [selected, setSelected] = useState(args.selected)
    return (
      <Metrics
        {...args}
        selected={selected}
        onSelect={(id) => {
          setSelected(id)
          args.onSelect(id)
        }}
      />
    )
  },
})

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("+144.4%")).toHaveClass("text-good")
    await expect(canvas.getByText("−4.9pp")).toHaveClass("text-bad")
    await expect(canvas.getByText("−3pp")).toHaveClass("text-good")
    await expect(canvas.getByText("2m 5s")).toBeVisible()
    const paid = canvas.getByRole("button", { name: /Subscriptions/ })
    await userEvent.click(paid)
    await expect(args.onSelect).toHaveBeenCalledWith("paid")
    await expect(paid).toHaveAttribute("aria-pressed", "true")
  },
})

export const SmallSample = meta.story({
  args: { smallSample: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("was 962")).toBeVisible()
    await expect(canvas.queryByText("+144.4%")).toBeNull()
    await expect(canvas.getByText("No comparison")).toBeVisible()
  },
})

export const Huge = meta.story({
  args: {
    items: [
      { id: "visitors", label: "Visitors", value: 48_234_567, before: 39_100_000 },
      { id: "sessions", label: "Sessions", value: 1_234_567_890, before: 1_100_000_000 },
      { id: "time", label: "Time on site", value: 40_000, before: 3600, format: "duration" },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("48.2M")).toBeVisible()
    await expect(canvas.getByText("1.2B")).toBeVisible()
    await expect(canvas.getByText("11h 6m")).toBeVisible()
  },
})

export const NoData = meta.story({
  args: { items: items.map((item) => ({ ...item, value: null, before: null })) },
})

const korean = ["방문자", "구독", "에러 없는 세션", "이탈률", "머문 시간"]

export const Korean = meta.story({
  globals: { locale: "ko" },
  args: { items: items.map((item, i) => ({ ...item, label: korean[i] })) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2분 5초")).toBeVisible()
    await expect(canvas.getByText("−4.9%p")).toBeVisible()
  },
})
