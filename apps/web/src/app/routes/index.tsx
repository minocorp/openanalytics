import { createFileRoute } from "@tanstack/react-router"

import { ProjectsPage } from "@/pages/projects"

import { Home } from "../layout/home"

export const Route = createFileRoute("/")({
  component: () => (
    <Home>
      <ProjectsPage />
    </Home>
  ),
})
