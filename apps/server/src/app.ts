import { accessOf } from "./access/access.ts"
import { createAuth, needsSetup } from "./access/auth.ts"
import { answerApi, describeApi } from "./api.ts"
import type { Context } from "./context.ts"
import type { Db } from "./db/connect.ts"
import { exportEvents } from "./events/export.ts"
import { sdkScript, webFiles } from "./files.ts"
import { createIngest } from "./ingest/receive.ts"
import type { Proxies } from "./ingest/visitor.ts"
import { answerMcp } from "./mcp.ts"

const preflight = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
}

export async function createApp({
  db,
  url,
  port,
  proxies = { count: 0 },
  now = () => new Date(),
  webRoot = `${import.meta.dir}/../../web/dist`,
}: {
  db: Db
  url: string
  port: number
  proxies?: Proxies
  now?: () => Date
  webRoot?: string
}) {
  const [{ auth, setupLink }, receive, script, description] = await Promise.all([
    createAuth({ db, url }),
    createIngest({ db, now, proxies }),
    sdkScript(),
    describeApi(url),
  ])
  const contextOf = async (request: Request): Promise<Context> => ({
    db,
    auth,
    url,
    now,
    access: await accessOf(db, auth, request.headers),
  })

  const server = Bun.serve({
    port,
    maxRequestBodySize: 100_000_000,
    routes: {
      "/e": {
        POST: (request, bun) => receive(request, bun.requestIP(request)?.address ?? ""),
        OPTIONS: () => new Response(null, { status: 204, headers: preflight }),
      },
      "/oa.js": script,
      "/health": () => new Response("ok"),
      "/api/openapi.json": () => Response.json(description),
      "/api/auth/*": (request) => auth.handler(request),
      "/api/projects/:project/events.csv": async (request) =>
        exportEvents(await contextOf(request), request.params.project),
      "/api/*": async (request) => answerApi(request, await contextOf(request)),
      "/mcp": async (request) => answerMcp(request, await contextOf(request)),
    },
    fetch: webFiles(webRoot),
    error(error) {
      console.error(error)
      return new Response(null, { status: 500 })
    },
  })

  return {
    server,
    auth,
    setupLink: (await needsSetup(db)) ? setupLink : null,
  }
}
