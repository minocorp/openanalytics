import { createFileRoute } from "@tanstack/react-router"

import { LoginPage, parseLogin } from "@/pages/login"

export const Route = createFileRoute("/login")({
  validateSearch: parseLogin,
  component: () => <LoginPage {...Route.useSearch()} />,
})
