import preview from "#.storybook/preview"
import { EllipsisIcon, PlusIcon } from "lucide-react"
import { expect, fn } from "storybook/test"

import { Button } from "./button"

const meta = preview.meta({
  title: "Primitives/Button",
  component: Button,
  args: { children: "Create project", onClick: fn() },
})

const variants = ["primary", "secondary", "ghost", "danger"] as const

export const Variants = meta.story({
  render: () => (
    <table className="border-separate border-spacing-x-4 border-spacing-y-2 text-ink-soft">
      <thead>
        <tr>
          {["Variant", "Rest", "Hover", "Pressed", "Focus", "Disabled", "Loading"].map((state) => (
            <th key={state} className="text-left text-xs font-normal">
              {state}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {variants.map((variant) => (
          <tr key={variant}>
            <th className="text-left font-mono font-normal">{variant}</th>
            {["", "pseudo-hover", "pseudo-active", "pseudo-focus-visible"].map((state) => (
              <td key={state}>
                <Button variant={variant} className={state}>
                  Save
                </Button>
              </td>
            ))}
            <td>
              <Button variant={variant} disabled>
                Save
              </Button>
            </td>
            <td>
              <Button variant={variant} loading>
                Save
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
})

export const Sizes = meta.story({
  render: () => (
    <div className="flex items-center gap-3">
      {(["sm", "md", "lg"] as const).map((size) => (
        <span key={size} className="flex gap-2">
          <Button size={size}>
            <PlusIcon />
            Add filter
          </Button>
          <Button size={size} icon aria-label="More">
            <EllipsisIcon />
          </Button>
        </span>
      ))}
    </div>
  ),
})

export const Loading = meta.story({
  args: { variant: "primary", loading: true },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Create project" })
    await userEvent.click(button)
    await expect(args.onClick).not.toHaveBeenCalled()
    await expect(button).toHaveAttribute("aria-busy", "true")
  },
})
