import preview from "#.storybook/preview"
import { useState } from "react"
import { expect } from "storybook/test"

import { Checkbox } from "./checkbox"
import { Field } from "./field"
import { RadioGroup } from "./radio-group"
import { Segmented } from "./segmented"
import { Switch } from "./switch"

const meta = preview.meta({ title: "Primitives/Checkbox, Switch and choices", component: Checkbox })

export const CheckboxAndSwitch = meta.story({
  render: () => (
    <div className="grid gap-3">
      <Field inline label="Leave out bots">
        <Checkbox defaultChecked />
      </Field>
      <Field inline label="Some projects">
        <Checkbox indeterminate />
      </Field>
      <Field inline label="Leave out my own visits">
        <Checkbox />
      </Field>
      <Field inline label="Not available" disabled>
        <Checkbox />
      </Field>
      <Field inline label="Session replay" description="Text that people type is always hidden.">
        <Switch />
      </Field>
      <Field inline label="Keep sessions with errors">
        <Switch defaultChecked />
      </Field>
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("Session replay"))
    await expect(canvas.getByRole("switch", { name: "Session replay" })).toBeChecked()
  },
})

export const Segments = meta.story({
  render: function Render() {
    const [value, setValue] = useState<"day" | "week" | "month">("day")
    return (
      <Segmented
        label="Unit"
        options={{ day: "Day", week: "Week", month: "Month" }}
        value={value}
        onValueChange={setValue}
      />
    )
  },
  play: async ({ canvas, userEvent }) => {
    const week = canvas.getByRole("button", { name: "Week" })
    await userEvent.click(week)
    await userEvent.click(week)
    await expect(week).toHaveAttribute("aria-pressed", "true")
  },
})

export const Radios = meta.story({
  render: function Render() {
    const [value, setValue] = useState<"admin" | "viewer">("viewer")
    return (
      <RadioGroup
        className="max-w-sm"
        label="Role"
        value={value}
        onValueChange={setValue}
        options={[
          { value: "admin", label: "Admin", description: "Changes settings and deletes data." },
          { value: "viewer", label: "Viewer", description: "Sees everything, changes nothing." },
        ]}
      />
    )
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("Admin"))
    await expect(canvas.getByRole("radio", { name: /Admin/ })).toBeChecked()
  },
})
