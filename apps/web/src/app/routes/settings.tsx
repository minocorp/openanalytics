import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/pages/settings"

import { Home } from "../layout/home"

export const Route = createFileRoute("/settings")({
  component: () => (
    <Home>
      <SettingsPage />
    </Home>
  ),
})
