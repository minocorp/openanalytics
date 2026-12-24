import { SmartCoercionPlugin } from "@orpc/json-schema"
import { OpenAPIGenerator } from "@orpc/openapi"
import { OpenAPIHandler } from "@orpc/openapi/fetch"
import { onError, ORPCError } from "@orpc/server"
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4"

import type { Context } from "./context.ts"
import { router } from "./router.ts"

const schemaConverters = [new ZodToJsonSchemaConverter()]

const handler = new OpenAPIHandler(router, {
  plugins: [new SmartCoercionPlugin({ schemaConverters })],
  interceptors: [
    onError((error) => {
      if (!(error instanceof ORPCError)) console.error(error)
    }),
  ],
})

export async function answerApi(request: Request, context: Context) {
  const { response } = await handler.handle(request, { prefix: "/api", context })
  return response ?? new Response(null, { status: 404 })
}

export const describeApi = (url: string) =>
  new OpenAPIGenerator({ schemaConverters }).generate(router, {
    info: { title: "OpenAnalytics", version: "1" },
    servers: [{ url: `${url}/api` }],
    security: [{ token: [] }],
    components: { securitySchemes: { token: { type: "http", scheme: "bearer" } } },
  })
