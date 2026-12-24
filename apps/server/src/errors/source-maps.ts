import { originalPositionFor, sourceContentFor, TraceMap } from "@jridgewell/trace-mapping"
import { and, desc, eq, inArray, sql } from "drizzle-orm"

import type { Frame } from "@openanalytics/contract"

import { allowedToWrite, projectOf } from "../access/access.ts"
import { api } from "../context.ts"
import type { Db } from "../db/connect.ts"
import { sourceMaps } from "../db/schema.ts"
import { recent } from "../recent.ts"
import { enclosingFunction } from "./enclosing.ts"
import { parseStack, type Place } from "./stack.ts"

const LIBRARY = /(^|\/)node_modules\/|^\0|^(webpack|vite|rolldown)\/|^</
const AROUND = 5
const LONGEST_LINE = 200

const tidy = (source: string) =>
  source.replace(/^webpack:\/\/[^/]*\//, "").replace(/^(\.{0,2}\/)+/, "")

function endings(file: string) {
  const parts = file.split("/").filter(Boolean)
  return parts.map((_, i) => parts.slice(i).join("/"))
}

function codeAround(source: string, line: number) {
  const from = Math.max(1, line - AROUND)
  const lines = source.split("\n").slice(from - 1, line + AROUND)
  return { from, lines: lines.map((text) => text.slice(0, LONGEST_LINE)) }
}

function original(map: TraceMap, place: Place): Frame & { source: string | null } {
  const { source, line, column, name } = originalPositionFor(map, {
    line: place.line,
    column: Math.max(0, place.column - 1),
  })
  if (source === null) return { ...place, library: true, source: null }
  const file = tidy(source)
  const content = sourceContentFor(map, source)
  const library = LIBRARY.test(file)
  const own = content && !library ? enclosingFunction(content, file, line, column) : ""
  return {
    function: own || (content && !library ? "" : (name ?? "")),
    file,
    line,
    column: column + 1,
    library,
    source: content,
  }
}

export type Located = { frames: Frame[]; mapped: boolean }
export type Locate = (project: string, version: string, stack: string) => Promise<Located>

const maps = recent<TraceMap | null>(4)
const located = recent<Located>(500)

export function locator(db: Db): Locate {
  async function load(project: string, version: string, file: string) {
    const [found] = await db
      .select({ content: sourceMaps.content })
      .from(sourceMaps)
      .where(and(eq(sourceMaps.projectId, project), inArray(sourceMaps.file, endings(file))))
      .orderBy(
        desc(eq(sourceMaps.version, version)),
        desc(sql`length(${sourceMaps.file})`),
        desc(sourceMaps.uploadedAt),
      )
      .limit(1)
    if (!found) return null
    const text = new TextDecoder().decode(await Bun.zstdDecompress(found.content))
    return new TraceMap(text)
  }

  async function locate(project: string, version: string, stack: string): Promise<Located> {
    let mapped = false
    let culprit: Frame | undefined
    const frames: Frame[] = []
    for (const place of parseStack(stack)) {
      const map = await maps.get(`${project} ${version} ${place.file}`, () =>
        load(project, version, place.file),
      )
      if (!map) {
        frames.push({ ...place, library: false })
        continue
      }
      mapped = true
      const { source, ...frame } = original(map, place)
      if (!culprit && !frame.library) {
        culprit = frame
        if (source) frame.code = codeAround(source, frame.line)
      }
      frames.push(frame)
    }
    return { frames, mapped }
  }

  return (project, version, stack) =>
    located.get(`${project} ${version} ${stack}`, () => locate(project, version, stack))
}

export const uploadSourceMap = api.uploadSourceMap.handler(async ({ context, input }) => {
  allowedToWrite(context)
  const project = await projectOf(context, input.project)
  const file = input.file.replace(/^(\.?\/)+/, "")
  const row = {
    projectId: project.id,
    file,
    version: input.version,
    content: await Bun.zstdCompress(input.map),
    uploadedAt: context.now(),
  }
  await context.db
    .insert(sourceMaps)
    .values(row)
    .onConflictDoUpdate({
      target: [sourceMaps.projectId, sourceMaps.file, sourceMaps.version],
      set: { content: row.content, uploadedAt: row.uploadedAt },
    })
  maps.forget(`${project.id} `)
  located.forget(`${project.id} `)
  return { file }
})
