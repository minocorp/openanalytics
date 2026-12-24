import { Link } from "@tanstack/react-router"
import { LayoutGridIcon, SettingsIcon } from "lucide-react"
import type { ReactNode } from "react"

import { useText } from "@/shared/i18n"
import { Desk, Paper, Sidebar } from "@openanalytics/ui/components/desk"
import { Logo } from "@openanalytics/ui/components/logo"
import { Nav, NavGroup, NavItem } from "@openanalytics/ui/components/nav"

import { DisplaySettings } from "./display-settings"
import { en } from "./text/en"
import { ko } from "./text/ko"

export function Home({ children }: { children: ReactNode }) {
  const t = useText({ en, ko })
  return (
    <Desk
      sidebar={
        <Sidebar logo={<Logo />}>
          <Nav aria-label={t.nav}>
            <NavGroup>
              <NavItem render={<Link to="/" activeOptions={{ exact: true }} />}>
                <LayoutGridIcon />
                {t.projects}
              </NavItem>
            </NavGroup>
            <NavGroup end>
              <NavItem render={<Link to="/settings" />}>
                <SettingsIcon />
                {t.settings}
              </NavItem>
              <DisplaySettings />
            </NavGroup>
          </Nav>
        </Sidebar>
      }
    >
      <Paper>{children}</Paper>
    </Desk>
  )
}
