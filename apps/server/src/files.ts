import { extname, join } from "node:path"

const compressible = new Set([".html", ".js", ".css", ".svg", ".json"])

function compressed(
  request: Request,
  body: Uint8Array<ArrayBuffer>,
  headers: Record<string, string>,
) {
  if (!request.headers.get("accept-encoding")?.includes("gzip"))
    return new Response(body, { headers })
  return new Response(Bun.gzipSync(body), {
    headers: { ...headers, "content-encoding": "gzip", vary: "accept-encoding" },
  })
}

export function webFiles(root: string) {
  return async (request: Request) => {
    const { pathname } = new URL(request.url)
    const named = Bun.file(join(root, pathname))
    const isFile = extname(pathname) !== "" && (await named.exists())
    if (!isFile && pathname.startsWith("/assets/")) return new Response(null, { status: 404 })
    const file = isFile ? named : Bun.file(join(root, "index.html"))
    if (!(await file.exists())) return new Response(null, { status: 404 })
    const headers = {
      "content-type": file.type,
      "cache-control": pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "content-security-policy": "frame-ancestors 'none'",
      "x-content-type-options": "nosniff",
    }
    return compressible.has(extname(file.name ?? ""))
      ? compressed(request, await file.bytes(), headers)
      : new Response(file, { headers })
  }
}

export async function sdkScript() {
  const { outputs } = await Bun.build({
    entrypoints: [Bun.fileURLToPath(import.meta.resolve("@openanalytics/sdk/script"))],
    target: "browser",
    format: "iife",
    minify: true,
  })
  const body = new Uint8Array(await outputs[0].arrayBuffer())
  return (request: Request) =>
    compressed(request, body, {
      "content-type": "text/javascript; charset=utf-8",
      "cache-control": "public, max-age=3600",
      "access-control-allow-origin": "*",
    })
}
