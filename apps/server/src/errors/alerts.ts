import { and, eq, isNotNull, sql } from "drizzle-orm"

import { DAY } from "../dates.ts"
import type { Db } from "../db/connect.ts"
import { issues, projects } from "../db/schema.ts"

const MOST_LISTED = 10
const LONGEST = 200
const PATIENCE = 10_000

type Message = { text: string; [key: string]: unknown }

const escapeForSlack = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

function bodyFor(address: string, message: Message) {
  const { hostname } = new URL(address)
  if (/(^|\.)discord(app)?\.com$/.test(hostname))
    return { content: message.text, allowed_mentions: { parse: [] } }
  if (hostname === "hooks.slack.com") return { text: escapeForSlack(message.text) }
  return message
}

export async function send(address: string, message: Message) {
  try {
    const { ok, status } = await fetch(address, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(bodyFor(address, message)),
      redirect: "manual",
      signal: AbortSignal.timeout(PATIENCE),
    })
    return { ok, answer: `It answered ${status}` }
  } catch {
    return { ok: false, answer: "It did not answer" }
  }
}

type Issue = typeof issues.$inferSelect

function messageFor(url: string, project: typeof projects.$inferSelect, waiting: Issue[]): Message {
  const listed = waiting.slice(0, MOST_LISTED).map((issue) => ({
    id: issue.id,
    reason: issue.alert,
    untrusted: { type: issue.type, message: issue.message.slice(0, LONGEST) },
    location: issue.location,
    version: issue.lastVersion,
    link: `${url}/p/${project.id}/errors/${issue.id}`,
  }))
  const lines = listed.map(({ reason, untrusted, version, link }) => {
    const [message] = untrusted.message.split("\n")
    return `${reason === "new" ? "New" : "Came back"}${version && ` in ${version}`}: ${untrusted.type}: ${message}\n${link}`
  })
  const more = waiting.length - listed.length
  if (more) lines.push(`and ${more} more: ${url}/p/${project.id}/errors`)
  return {
    text: `${project.name}\n${lines.join("\n")}`,
    project: project.id,
    total: waiting.length,
    errors: listed,
  }
}

export async function sendAlerts(db: Db, url: string, now: Date) {
  const waiting = await db
    .select()
    .from(issues)
    .innerJoin(projects, eq(projects.id, issues.projectId))
    .where(isNotNull(issues.alert))
    .orderBy(issues.id)
  const old = now.getTime() - DAY
  await Promise.all(
    [...Map.groupBy(waiting, (row) => row.projects.id).values()].map(async (rows) => {
      const [{ projects: project }] = rows
      const recent = rows.filter(
        ({ issues: issue }) => (issue.returnedAt ?? issue.firstSeenAt).getTime() > old,
      )
      const isDone =
        !project.webhook ||
        !recent.length ||
        (
          await send(
            project.webhook,
            messageFor(
              url,
              project,
              recent.map((row) => row.issues),
            ),
          )
        ).ok
      if (isDone)
        await db
          .update(issues)
          .set({ alert: null })
          .where(
            and(
              eq(issues.projectId, project.id),
              sql`${issues.id} = any(${sql.param(rows.map((row) => row.issues.id))}::int[])`,
            ),
          )
    }),
  )
}
