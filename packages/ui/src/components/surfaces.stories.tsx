import preview from "#.storybook/preview"
import { expect, waitFor } from "storybook/test"

import { Badge } from "./badge"
import { Card } from "./card"
import { CopyButton, CopyField } from "./copy-button"
import { Kbd } from "./kbd"
import { Cell, Heading, Row, Table } from "./table"

const meta = preview.meta({ title: "Primitives/Card, Table and Copy", component: Card })

const issues = [
  ["SyncConflictError", "Server version is newer (409)", "Open", 556, 308, "2.4.0"],
  ["TypeError", "Cannot read properties of undefined", "Fixed", 131, 121, "2.2.0"],
] as const

export const Issues = meta.story({
  render: () => (
    <Card title="Issues" action={<CopyButton text="…" label="Copy for an agent" />}>
      <Table>
        <thead>
          <Row>
            <Heading>Issue</Heading>
            <Heading>Status</Heading>
            <Heading number>Events</Heading>
            <Heading number>People</Heading>
            <Heading>First seen in</Heading>
          </Row>
        </thead>
        <tbody>
          {issues.map(([name, message, status, events, people, version]) => (
            <Row key={name}>
              <Cell>
                <div className="font-medium">{name}</div>
                <div className="text-ink-soft">{message}</div>
              </Cell>
              <Cell>
                <Badge tone={status === "Open" ? "bad" : "good"}>{status}</Badge>
              </Cell>
              <Cell number>{events}</Cell>
              <Cell number>{people}</Cell>
              <Cell>{version}</Cell>
            </Row>
          ))}
        </tbody>
      </Table>
    </Card>
  ),
})

export const Copy = meta.story({
  render: () => (
    <Card title="Install" padded className="max-w-md">
      <CopyField text="npm install @openanalytics/web" />
      <p className="mt-3 text-ink-soft">
        Or press <Kbd>⌘</Kbd> <Kbd>C</Kbd>
      </p>
    </Card>
  ),
  beforeEach: () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(canvas.getByRole("button", { name: "Copied" })).toBeVisible())
  },
})
