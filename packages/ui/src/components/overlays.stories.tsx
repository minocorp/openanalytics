import preview from "#.storybook/preview"
import { EllipsisIcon } from "lucide-react"
import { expect, fn, screen, waitFor } from "storybook/test"

import { Button } from "./button"
import { Dialog, DialogClose } from "./dialog"
import { Field } from "./field"
import { Input } from "./input"
import { Menu, MenuItem, MenuSeparator } from "./menu"
import { Popover } from "./popover"
import { Timeline } from "./timeline"
import { ToastProvider, useToast } from "./toast"
import { Tooltip } from "./tooltip"

const meta = preview.meta({
  title: "Primitives/Overlays",
  parameters: { docs: { story: { inline: false, height: "320px" } } },
})

const remove = fn()
const opaque = (role: string) =>
  waitFor(() => expect(getComputedStyle(screen.getByRole(role)).opacity).toBe("1"))

export const Decision = meta.story({
  render: () => (
    <Dialog
      trigger={<Button variant="danger">Delete person</Button>}
      title="Delete u_nra9hh?"
      description="Removes 42 events and 2 errors. This cannot be undone."
      footer={
        <>
          <DialogClose>
            <Button>Cancel</Button>
          </DialogClose>
          <DialogClose>
            <Button variant="danger" onClick={remove}>
              Delete person
            </Button>
          </DialogClose>
        </>
      }
    />
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Delete person" })
    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(remove).not.toHaveBeenCalled()
    await expect(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await opaque("dialog")
  },
})

export const Side = meta.story({
  render: () => (
    <Dialog
      placement="side"
      trigger={<Button>u_nra9hh</Button>}
      title="u_nra9hh"
      description="iOS 2.4.0, United Kingdom"
    >
      <Timeline
        items={[
          { time: "19:46:01", kind: "event", name: "signed_in" },
          { time: "19:46:40", kind: "page", name: "/today" },
          { time: "19:48:47", kind: "error", name: "SyncConflictError" },
        ]}
      />
    </Dialog>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "u_nra9hh" }))
    await opaque("dialog")
  },
})

export const Actions = meta.story({
  render: () => (
    <Menu
      align="start"
      trigger={
        <Button icon aria-label="More">
          <EllipsisIcon />
        </Button>
      }
    >
      <MenuItem>Copy for an agent</MenuItem>
      <MenuItem>Ignore</MenuItem>
      <MenuSeparator />
      <MenuItem danger>Delete issue</MenuItem>
    </Menu>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "More" }))
    await opaque("menu")
  },
})

export const SmallForm = meta.story({
  render: () => (
    <Popover trigger={<Button>Save group</Button>} label="Save group">
      <Field label="Name" description="People who match these filters, now and later.">
        <Input placeholder="Paying customers" />
      </Field>
      <Button variant="primary" className="mt-3">
        Save group
      </Button>
    </Popover>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save group" }))
    await opaque("dialog")
    await expect(screen.getByRole("textbox", { name: "Name" })).toBeVisible()
  },
})

export const Hint = meta.story({
  render: () => (
    <Tooltip text="More actions">
      <Button icon aria-label="More actions">
        <EllipsisIcon />
      </Button>
    </Tooltip>
  ),
  play: async ({ userEvent }) => {
    await userEvent.tab()
    await expect(await screen.findByText("More actions")).toBeVisible()
  },
})

function Revoke() {
  const toast = useToast()
  return <Button onClick={() => toast.add({ title: "Key revoked", timeout: 0 })}>Revoke key</Button>
}

export const Confirmation = meta.story({
  render: () => (
    <ToastProvider>
      <Revoke />
    </ToastProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Revoke key" }))
    await waitFor(() => expect(screen.getByText("Key revoked")).toBeVisible())
  },
})
