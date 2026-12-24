import { and, eq } from "drizzle-orm"

import type { Frame } from "@openanalytics/contract"

import type { Transaction } from "../db/connect.ts"
import { issues, type projects, releases } from "../db/schema.ts"
import type { Located } from "./source-maps.ts"

const DEEPEST = 5
const CHANGING = /\b[0-9a-f]{8,}\b|[0-9a-f]{8}-[0-9a-f-]{27}|\d+/gi

type Thrown = { type: string; message: string } & Located
export type Seen = {
  fingerprint: string
  type: string
  message: string
  location: Pick<Frame, "function" | "file" | "line"> | null
  at: Date
}
type Project = typeof projects.$inferSelect
type Issue = typeof issues.$inferSelect

export function identify({ type, message, frames, mapped }: Thrown): Omit<Seen, "at"> {
  const own = frames.filter(({ library }) => !library)
  const chosen = own.length ? own : frames
  const places = chosen.map((frame) => `${frame.file} ${frame.function}`)
  const about = mapped
    ? places.filter((place, i) => place !== places[i - 1]).slice(0, DEEPEST)
    : [message.replace(CHANGING, "#")]
  const [first] = chosen
  return {
    type,
    message,
    fingerprint: new Bun.CryptoHasher("sha256")
      .update(JSON.stringify([type, ...about]))
      .digest("base64url"),
    location: first ? { function: first.function, file: first.file, line: first.line } : null,
  }
}

async function cameBack(tx: Transaction, issue: Issue, version: string, at: Date) {
  if (issue.status !== "resolved" || !issue.resolvedAt) return false
  if (!version) return at > issue.resolvedAt
  if (version === issue.resolvedIn) return true
  const since = async (name: string) => {
    const [release] = await tx
      .select({ at: releases.firstSeenAt })
      .from(releases)
      .where(and(eq(releases.projectId, issue.projectId), eq(releases.version, name)))
    return release?.at
  }
  const [seen, fixed] = [await since(version), issue.resolvedIn && (await since(issue.resolvedIn))]
  if (!seen) return false
  return fixed ? seen >= fixed : seen > issue.resolvedAt
}

export async function recordIssue(
  tx: Transaction,
  project: Project,
  version: string,
  seen: Seen,
): Promise<number> {
  const { fingerprint, at, ...about } = seen
  const same = and(eq(issues.projectId, project.id), eq(issues.fingerprint, fingerprint))
  const alert = (reason: "new" | "returned") => (project.webhook ? reason : null)

  const [known] = await tx.select().from(issues).where(same).for("update")
  if (!known) {
    const [created] = await tx
      .insert(issues)
      .values({
        projectId: project.id,
        fingerprint,
        ...about,
        alert: alert("new"),
        firstSeenAt: at,
        lastSeenAt: at,
        firstVersion: version,
        lastVersion: version,
      })
      .onConflictDoNothing()
      .returning({ id: issues.id })
    return created ? created.id : recordIssue(tx, project, version, seen)
  }

  const isLatest = at >= known.lastSeenAt
  await tx
    .update(issues)
    .set({
      ...(isLatest && { ...about, lastSeenAt: at, lastVersion: version }),
      ...(at < known.firstSeenAt && { firstSeenAt: at, firstVersion: version }),
      ...((await cameBack(tx, known, version, at)) && {
        status: "open" as const,
        returnedAt: at,
        alert: alert("returned"),
      }),
    })
    .where(eq(issues.id, known.id))
  return known.id
}
