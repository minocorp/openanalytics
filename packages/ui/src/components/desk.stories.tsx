import preview from "#.storybook/preview"
import {
  BugIcon,
  CalendarIcon,
  FunnelIcon,
  LayoutDashboardIcon,
  ListFilterIcon,
  SettingsIcon,
  TrendingUpIcon,
} from "lucide-react"
import { fn } from "storybook/test"

import { Button } from "./button"
import { Desk, Paper, Sidebar } from "./desk"
import { FilterBar } from "./filter-bar"
import { Logo } from "./logo"
import { Nav, NavGroup, NavItem } from "./nav"
import { Select } from "./select"

const sidebar = (
  <Sidebar
    logo={<Logo />}
    top={
      <Select
        label="Project"
        className="w-fit md:w-full"
        options={{ app: "My app" }}
        value="app"
        onValueChange={fn()}
      />
    }
  >
    <Nav aria-label="Pages">
      <NavGroup>
        <NavItem href="#" current>
          <LayoutDashboardIcon />
          Overview
        </NavItem>
        <NavItem href="#">
          <BugIcon />
          Errors
        </NavItem>
      </NavGroup>
      <NavGroup label="Explore">
        <NavItem href="#">
          <TrendingUpIcon />
          Trend
        </NavItem>
        <NavItem href="#">
          <FunnelIcon />
          Funnel
        </NavItem>
      </NavGroup>
      <NavGroup end>
        <NavItem href="#">
          <SettingsIcon />
          Settings
        </NavItem>
      </NavGroup>
    </Nav>
  </Sidebar>
)
const bar = (
  <FilterBar
    period={
      <Select
        label="Period"
        icon={<CalendarIcon />}
        options={{ "28": "Last 4 weeks" }}
        value="28"
        onValueChange={fn()}
      />
    }
    add={
      <Button>
        <ListFilterIcon />
        Filter
      </Button>
    }
    filters={[{ id: "browser", label: "Browser", value: "Safari" }]}
    people={2910}
    onRemove={fn()}
    onPeople={fn()}
  />
)
const page = (
  <div className="h-300">
    <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
  </div>
)

const meta = preview.meta({
  title: "Data/Desk",
  component: Desk,
  parameters: { layout: "fullscreen" },
  args: {
    sidebar,
    children: <Paper bar={bar}>{page}</Paper>,
  },
})

export const Default = meta.story()

export const WithoutFilters = meta.story({ args: { children: <Paper>{page}</Paper> } })
