import preview from "#.storybook/preview"
import { useState } from "react"
import { expect, screen, waitFor, within } from "storybook/test"

import { Combobox } from "./combobox"
import { Select } from "./select"

const meta = preview.meta({ title: "Primitives/Select and Combobox" })

const periods = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" }
const events = [
  "checkout_started",
  "file_exported",
  "item_created",
  "note_opened",
  "signed_in",
  "signed_up",
  "subscription_upgraded",
]

export const ShortList = meta.story({
  render: function Render() {
    const [value, setValue] = useState<keyof typeof periods>("30")
    return (
      <div className="p-2">
        <Select label="Period" options={periods} value={value} onValueChange={setValue} />
      </div>
    )
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Period" })
    await userEvent.click(trigger)
    const option = await screen.findByRole("option", { name: "Last 7 days" })
    const left = (text: HTMLElement) => Math.round(text.getBoundingClientRect().left)
    await waitFor(() =>
      expect(left(within(option).getByText("Last 7 days"))).toBe(
        left(within(trigger).getByText("Last 30 days")),
      ),
    )
    await userEvent.click(option)
    await expect(trigger).toHaveTextContent("Last 7 days")
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull())
  },
})

export const LongList = meta.story({
  render: function Render() {
    const [value, setValue] = useState<string | null>(null)
    return (
      <Combobox
        code
        label="Event"
        placeholder="Choose an event"
        options={events}
        value={value}
        onValueChange={setValue}
      />
    )
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Event" }))
    const search = await screen.findByPlaceholderText("Search")
    await userEvent.type(search, "nothing like this")
    await expect(await screen.findByText("No matches")).toBeVisible()
    await userEvent.clear(search)
    await userEvent.type(search, "signed")
    await expect(await screen.findAllByRole("option")).toHaveLength(2)
  },
})
