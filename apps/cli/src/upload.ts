import { readdir, rm } from "node:fs/promises"
import { join } from "node:path"
import { z } from "zod"

const Input = z.object({
  project: z.string().describe("The id of a project, as listed by projects"),
  folder: z.string().describe("The built site, as it is served"),
  version: z.string().optional().describe("The same version the site reports"),
  keep: z.boolean().default(false).describe("Leaves the source maps in the folder"),
})

export const UPLOAD = {
  description:
    "Uploads the source maps of a built site and removes them from the folder. Run it before you deploy.",
  schema: Input,
}

export async function upload(send: (input: unknown) => Promise<unknown>, given: unknown) {
  const { project, folder, version, keep } = Input.parse(given)
  const names = await readdir(folder, { recursive: true })
  const maps = names.filter((name) => /\.[cm]?js\.map$/.test(name)).toSorted()
  if (!maps.length) throw new Error(`There are no source maps in ${folder}`)
  for (const name of maps) {
    const path = join(folder, name)
    const file = name.replaceAll("\\", "/").replace(/\.map$/, "")
    await send({ project, version, file, map: await Bun.file(path).text() })
    if (!keep) await rm(path)
  }
  return { uploaded: maps.length, removed: keep ? 0 : maps.length }
}
