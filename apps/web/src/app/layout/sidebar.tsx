import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import {
  BugIcon,
  CalendarSyncIcon,
  FunnelIcon,
  GaugeIcon,
  LayoutDashboardIcon,
  MousePointerClickIcon,
  RouteIcon,
  SettingsIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react"
import { useEffect, useRef } from "react"

import type { Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Sidebar } from "@openanalytics/ui/components/desk"
import { Logo } from "@openanalytics/ui/components/logo"
import { Nav, NavGroup, NavItem } from "@openanalytics/ui/components/nav"
import { Select } from "@openanalytics/ui/components/select"

import { DisplaySettings } from "./display-settings"
import { en } from "./text/en"
import { ko } from "./text/ko"

const kinds = [
  ["trend", TrendingUpIcon],
  ["funnel", FunnelIcon],
  ["retention", CalendarSyncIcon],
  ["paths", RouteIcon],
  ["speed", GaugeIcon],
] as const

export function ProjectSidebar({ project, projects }: { project: Project; projects: Project[] }) {
  const t = useText({ en, ko })
  const navigate = useNavigate()
  const params = { project: project.id }
  const nav = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    const row = nav.current!
    const current = row.querySelector<HTMLElement>("[aria-current]")
    if (current) row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2
  }, [pathname])
  return (
    <Sidebar
      logo={
        <Link to="/" aria-label={t.home} className="block rounded-md focus-pen">
          <Logo />
        </Link>
      }
      top={
        <Select
          label={t.project}
          className="w-fit md:w-full"
          options={Object.fromEntries(projects.map(({ id, name }) => [id, name]))}
          value={project.id}
          onValueChange={(id) =>
            navigate({ to: "/p/$project", params: { project: id }, search: { filters: {} } })
          }
        />
      }
    >
      <Nav ref={nav} aria-label={t.nav}>
        <NavGroup>
          <NavItem
            render={
              <Link
                to="/p/$project"
                params={params}
                activeOptions={{ exact: true, includeSearch: false }}
              />
            }
          >
            <LayoutDashboardIcon />
            {t.overview}
          </NavItem>
          <NavItem render={<Link to="/p/$project/errors" params={params} />}>
            <BugIcon />
            {t.errors}
          </NavItem>
          <NavItem render={<Link to="/p/$project/people" params={params} />}>
            <UsersIcon />
            {t.people}
          </NavItem>
          <NavItem render={<Link to="/p/$project/events" params={params} />}>
            <MousePointerClickIcon />
            {t.events}
          </NavItem>
        </NavGroup>
        <NavGroup label={t.explore}>
          {kinds.map(([kind, Icon]) => (
            <NavItem
              key={kind}
              render={<Link to="/p/$project/explore/$kind" params={{ ...params, kind }} />}
            >
              <Icon />
              {t.kinds[kind]}
            </NavItem>
          ))}
        </NavGroup>
        <NavGroup end>
          <NavItem render={<Link to="/p/$project/settings" params={params} />}>
            <SettingsIcon />
            {t.settings}
          </NavItem>
          <DisplaySettings />
        </NavGroup>
      </Nav>
    </Sidebar>
  )
}
