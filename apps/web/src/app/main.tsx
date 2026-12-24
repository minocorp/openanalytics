import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { isRefused, isSignedOut } from "@/shared/api"
import { PreferencesProvider } from "@/shared/i18n"
import { NotFound } from "@/shared/ui"

import { routeTree } from "./routeTree.gen"
import "./styles.css"

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      const { pathname, href } = router.state.location
      if (isSignedOut(error) && pathname !== "/login")
        void router.navigate({ to: "/login", search: { to: href }, replace: true })
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failures, error) => failures < 2 && !isRefused(error),
    },
  },
})

const router = createRouter({ routeTree, defaultNotFoundComponent: () => <NotFound /> })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PreferencesProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </PreferencesProvider>
  </StrictMode>,
)
