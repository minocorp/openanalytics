import { createORPCClient, ORPCError } from "@orpc/client"
import type { ContractRouterClient } from "@orpc/contract"
import { OpenAPILink } from "@orpc/openapi-client/fetch"
import { createTanstackQueryUtils } from "@orpc/tanstack-query"

import { contract } from "@openanalytics/contract"

const client: ContractRouterClient<typeof contract> = createORPCClient(
  new OpenAPILink(contract, { url: `${location.origin}/api` }),
)

export const api = createTanstackQueryUtils(client)

export const isRefused = (error: unknown) => error instanceof ORPCError && error.status < 500
export const isSignedOut = (error: unknown) => error instanceof ORPCError && error.status === 401
