import preview from "#.storybook/preview"
import {
  BugIcon,
  CalendarSyncIcon,
  FunnelIcon,
  LayoutDashboardIcon,
  MousePointerClickIcon,
  RouteIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react"
import { expect } from "storybook/test"

import { Nav, NavGroup, NavItem } from "./nav"
import { Tab, TabList, TabPanel, Tabs } from "./tabs"

const meta = preview.meta({ title: "Primitives/Nav and Tabs", component: Nav })

const pages = [
  ["Overview", LayoutDashboardIcon],
  ["Errors", BugIcon],
  ["People", UsersIcon],
  ["Events", MousePointerClickIcon],
] as const
const explore = [
  ["Trend", TrendingUpIcon],
  ["Funnel", FunnelIcon],
  ["Retention", CalendarSyncIcon],
  ["Paths", RouteIcon],
] as const

export const Pages = meta.story({
  render: () => (
    <Nav aria-label="Pages" className="md:w-60">
      <NavGroup>
        {pages.map(([page, Icon]) => (
          <NavItem key={page} href="#" current={page === "Overview"}>
            <Icon />
            {page}
          </NavItem>
        ))}
      </NavGroup>
      <NavGroup label="Explore">
        {explore.map(([page, Icon]) => (
          <NavItem key={page} href="#">
            <Icon />
            {page}
          </NavItem>
        ))}
      </NavGroup>
    </Nav>
  ),
})

export const Views = meta.story({
  render: () => (
    <Tabs defaultValue="trend">
      <TabList end="Visitors">
        <Tab value="trend">Trend</Tab>
        <Tab value="funnel">Funnel</Tab>
        <Tab value="retention">Retention</Tab>
      </TabList>
      <TabPanel className="p-4" value="trend">
        How it changes by day
      </TabPanel>
      <TabPanel className="p-4" value="funnel">
        Who is left at each step
      </TabPanel>
      <TabPanel className="p-4" value="retention">
        Who comes back
      </TabPanel>
    </Tabs>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Funnel" }))
    await expect(canvas.getByText("Who is left at each step")).toBeVisible()
  },
})
