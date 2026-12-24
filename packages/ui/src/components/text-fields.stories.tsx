import preview from "#.storybook/preview"
import { expect } from "storybook/test"

import { Field } from "./field"
import { Input } from "./input"
import { Textarea } from "./textarea"

const meta = preview.meta({ title: "Primitives/Input and Textarea", component: Input })

export const States = meta.story({
  render: () => (
    <div className="grid max-w-sm gap-4">
      <Field label="Name">
        <Input defaultValue="My app" />
      </Field>
      <Field label="Focused">
        <Input defaultValue="My app" className="pseudo-focus-visible" />
      </Field>
      <Field label="Key name" description="Something you will recognize later.">
        <Input placeholder="CI" />
      </Field>
      <Field label="Allowed domain" error="Not a valid address. Example: https://myapp.com">
        <Input defaultValue="https//myapp.com" />
      </Field>
      <Field label="Project ID" disabled>
        <Input defaultValue="prj_4f0Ol1" />
      </Field>
      <Field label="Paths to leave out" description="One per line.">
        <Textarea defaultValue={"/admin\n/preview"} />
      </Field>
    </div>
  ),
  play: async ({ canvas }) => {
    const domain = canvas.getByRole("textbox", { name: "Allowed domain" })
    await expect(domain).toBeInvalid()
    await expect(domain).toHaveAccessibleDescription(/Not a valid address/)
    await expect(canvas.getByRole("textbox", { name: "Project ID" })).toBeDisabled()
  },
})
