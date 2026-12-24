import preview from "#.storybook/preview"
import { expect } from "storybook/test"

import { Card } from "./card"
import { LineChart } from "./line-chart"

const labels = Array.from({ length: 30 }, (_, i) => (i < 8 ? `Nov ${i + 23}` : `Dec ${i - 7}`))
const wave = (base: number, growth: number) =>
  labels.map((_, i) => Math.round(base + growth * i + base * 0.2 * Math.sin(i * 1.7)))

const meta = preview.meta({
  title: "Data/LineChart",
  component: LineChart,
  args: {
    labels,
    series: [
      { name: "This period", values: wave(240, 8), total: 2351 },
      { name: "Previous period", values: wave(40, 5), total: 962, muted: true },
    ],
    markers: [{ label: "Dec 7", text: "2.4.0 released" }],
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
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByText("2,351")).toBeVisible()
    await expect(canvasElement.querySelectorAll("path.recharts-line-curve")).toHaveLength(2)
    await userEvent.click(canvas.getByText("View as table"))
    await expect(canvas.getAllByRole("row")).toHaveLength(31)
  },
})

export const FiveSeriesAndOther = meta.story({
  args: {
    markers: [],
    series: [
      { name: "Web", values: wave(200, 4), total: 4431 },
      { name: "iOS", values: wave(140, 3), total: 2939 },
      { name: "macOS", values: wave(90, 2), total: 1660 },
      { name: "Android", values: wave(60, 1), total: 1098 },
      { name: "Windows", values: wave(35, 1), total: 640 },
      { name: "Other", values: wave(15, 0), total: 212, muted: true },
    ],
  },
})

export const TwoMeasures = meta.story({
  args: {
    series: [
      { name: "Visitors", values: wave(240, 8), total: 2351 },
      { name: "Period before", values: wave(220, 5), total: 2102, muted: true },
    ],
    below: {
      format: "percent",
      series: [
        {
          name: "Error-free sessions",
          values: labels.map((_, i) => (i < 14 ? 0.99 : 0.86 + 0.02 * Math.sin(i))),
          total: 0.915,
        },
        { name: "Period before", values: labels.map(() => 0.985), total: 0.985, muted: true },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll("path.recharts-line-curve")).toHaveLength(4)
    const [marker, ...others] = canvasElement.querySelectorAll(".recharts-reference-line-line")
    await expect(others).toHaveLength(0)
    await expect(marker.getBoundingClientRect().height).toBeGreaterThan(300)
  },
})

export const Percent = meta.story({
  args: {
    format: "percent",
    series: [
      {
        name: "Error-free sessions",
        values: labels.map((_, i) => (i < 14 ? 0.98 : i === 20 ? null : 0.98 - (i - 14) * 0.02)),
        total: 0.915,
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("100%")).toBeVisible()
    await expect(canvas.getByText("60%")).toBeVisible()
  },
})

export const LowPercent = meta.story({
  args: {
    format: "percent",
    series: [
      { name: "Bounce rate", values: labels.map((_, i) => 0.25 + 0.08 * Math.sin(i)), total: 0.25 },
    ],
  },
  play: async ({ canvas }) => {
    for (const tick of ["0%", "20%", "40%"]) await expect(canvas.getByText(tick)).toBeVisible()
  },
})
