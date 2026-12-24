import preview from "#.storybook/preview"
import { EllipsisIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { expect } from "storybook/test"

import { Badge } from "./badge"
import { Button } from "./button"
import { Card } from "./card"
import { Checkbox } from "./checkbox"
import { Combobox } from "./combobox"
import { CopyField } from "./copy-button"
import { Field } from "./field"
import { Input } from "./input"
import { Notice } from "./notice"
import { RadioGroup } from "./radio-group"
import { Segmented } from "./segmented"
import { Select } from "./select"
import { Switch } from "./switch"
import { Cell, Heading, Row, Table } from "./table"
import { Tab, TabList, TabPanel, Tabs } from "./tabs"

const meta = preview.meta({ title: "Primitives/Overview" })

function Controls() {
  const [period, setPeriod] = useState<"7" | "30">("30")
  const [event, setEvent] = useState("signed_in")
  const [unit, setUnit] = useState<"day" | "week">("day")
  return (
    <div data-testid="row" className="flex flex-wrap items-center gap-2">
      <Button variant="primary">Create project</Button>
      <Button>
        <PlusIcon />
        Add filter
      </Button>
      <Button variant="ghost">Cancel</Button>
      <Button icon aria-label="More">
        <EllipsisIcon />
      </Button>
      <Select
        label="Period"
        options={{ "7": "Last 7 days", "30": "Last 30 days" }}
        value={period}
        onValueChange={setPeriod}
      />
      <Combobox
        code
        label="Event"
        placeholder="Choose an event"
        options={["signed_in", "checkout_started"]}
        value={event}
        onValueChange={setEvent}
      />
      <Segmented
        label="Unit"
        options={{ day: "Day", week: "Week" }}
        value={unit}
        onValueChange={setUnit}
      />
      <Input aria-label="Search" placeholder="Search people" className="w-44" />
    </div>
  )
}

export const OneHeight = meta.story({
  render: () => <Controls />,
  play: async ({ canvas }) => {
    const controls = canvas.getByTestId("row").querySelectorAll(":scope > :not([aria-hidden])")
    const heights = [...controls].map((control) => control.getBoundingClientRect().height)
    await expect([...new Set(heights)]).toEqual([32])
  },
})

export const Together = meta.story({
  render: function Render() {
    const [zone, setZone] = useState("Asia/Seoul")
    const [role, setRole] = useState<"admin" | "viewer">("viewer")
    return (
      <div className="grid max-w-3xl gap-4">
        <Notice
          tone="caution"
          title="No source maps for 2.4.1"
          action={<Button>Copy command</Button>}
        >
          Errors from this version show minified locations.
        </Notice>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Card title="Project" padded>
            <div className="grid gap-4">
              <Field label="Name">
                <Input defaultValue="My app" />
              </Field>
              <Field label="Allowed domain" error="Not a valid address. Example: https://myapp.com">
                <Input defaultValue="https//myapp.com" />
              </Field>
              <Field label="Time zone" description="Days start at midnight here.">
                <Combobox
                  placeholder="Choose a time zone"
                  options={["America/New_York", "Asia/Seoul", "Europe/London"]}
                  value={zone}
                  onValueChange={setZone}
                  className="w-full"
                />
              </Field>
              <Field
                inline
                label="Recognize returning visitors"
                description="Stores an ID in the visitor's browser."
              >
                <Switch />
              </Field>
              <Field inline label="Leave out bots">
                <Checkbox defaultChecked />
              </Field>
            </div>
          </Card>
          <div className="grid gap-4">
            <Card title="Install" padded>
              <CopyField text="npm install @openanalytics/web" />
            </Card>
            <RadioGroup
              label="Role"
              value={role}
              onValueChange={setRole}
              options={[
                {
                  value: "admin",
                  label: "Admin",
                  description: "Changes settings and deletes data.",
                },
                {
                  value: "viewer",
                  label: "Viewer",
                  description: "Sees everything, changes nothing.",
                },
              ]}
            />
          </div>
        </div>
        <Card>
          <Tabs defaultValue="open">
            <TabList end="Last 30 days">
              <Tab value="open">Open</Tab>
              <Tab value="fixed">Fixed</Tab>
            </TabList>
            <TabPanel value="open">
              <Table>
                <thead>
                  <Row>
                    <Heading>Issue</Heading>
                    <Heading>Status</Heading>
                    <Heading number>People</Heading>
                  </Row>
                </thead>
                <tbody>
                  <Row>
                    <Cell>
                      <span className="font-medium">SyncConflictError</span>
                    </Cell>
                    <Cell>
                      <Badge tone="bad">Open</Badge>
                    </Cell>
                    <Cell number>308</Cell>
                  </Row>
                </tbody>
              </Table>
            </TabPanel>
            <TabPanel value="fixed" />
          </Tabs>
        </Card>
      </div>
    )
  },
})
