import preview from "#.storybook/preview"
import { PlusIcon } from "lucide-react"
import { expect, fn } from "storybook/test"

import { Button } from "./button"
import { FilterBar } from "./filter-bar"
import { Select } from "./select"

const meta = preview.meta({
  title: "Data/FilterBar",
  component: FilterBar,
  parameters: { layout: "fullscreen" },
  args: {
    period: (
      <Select label="Period" options={{ "30": "Last 30 days" }} value="30" onValueChange={fn()} />
    ),
    add: (
      <Button>
        <PlusIcon />
        Filter
      </Button>
    ),
    filters: [
      { id: "platform", label: "Platform", value: "iOS" },
      { id: "error", label: "Had error", value: "SyncConflictError" },
    ],
    people: 213,
    onRemove: fn(),
    onPeople: fn(),
  },
})

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove filter iOS" }))
    await expect(args.onRemove).toHaveBeenCalledWith("platform")
    await userEvent.click(canvas.getByRole("button", { name: "213 people" }))
    await expect(args.onPeople).toHaveBeenCalled()
  },
})

export const NoFilters = meta.story({ args: { filters: [], people: 2351 } })
