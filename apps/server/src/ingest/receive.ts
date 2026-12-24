import { and, eq, sql } from "drizzle-orm"

import { Batch } from "@openanalytics/contract/ingest"

import { dateIn, DAY } from "../dates.ts"
import type { Db } from "../db/connect.ts"
import { batches, events, people, projects, releases } from "../db/schema.ts"
import { identify, recordIssue, type Seen } from "../errors/issues.ts"
import { locator } from "../errors/source-maps.ts"
import { clean, fit, type Json, tidyPath } from "./clean.ts"
import { joined, lockPerson, rebuildSessions, type Span } from "./sessions.ts"
import {
  clientAddress,
  countryLookup,
  describeAgent,
  isIgnoredAddress,
  isIgnoredPath,
  type Proxies,
  visitorIds,
} from "./visitor.ts"

const EVENTS_PER_MINUTE = 2_000
const ERRORS_PER_MINUTE = 100
const LARGEST = 1_000_000
const OLDEST = 3 * DAY

const isLocal = (host: string) =>
  /^(localhost|127(\.\d+){3}|\[::1\]|.+\.(localhost|local))$/.test(host)

function limiter(most: number) {
  let minute = 0
  let counts = new Map<string, number>()
  return (key: string, amount: number, now: number) => {
    const current = Math.floor(now / 60_000)
    if (current !== minute) {
      minute = current
      counts = new Map()
    }
    const count = (counts.get(key) ?? 0) + amount
    counts.set(key, count)
    return count > most
  }
}

const spanOf = ({ at, seconds }: { at: Date; seconds: number }): Span => ({
  from: new Date(at.getTime() - seconds * 1000),
  to: at,
})

const text = (value: Json | undefined) => (typeof value === "string" ? value : "")

const answer = (status: number) =>
  new Response(null, { status, headers: { "access-control-allow-origin": "*" } })

export async function createIngest({
  db,
  now,
  proxies,
}: {
  db: Db
  now: () => Date
  proxies: Proxies
}) {
  const countryOf = await countryLookup()
  const ids = visitorIds(db)
  const isTooMuch = limiter(EVENTS_PER_MINUTE)
  const isTooManyErrors = limiter(ERRORS_PER_MINUTE)
  const locate = locator(db)

  async function describeError(project: string, version: string, sent: Record<string, Json>) {
    const { stack, type, message, ...context } = sent
    const located = await locate(project, version, text(stack))
    const thrown = { type: text(type) || "Error", message: text(message) }
    return {
      properties: { ...context, ...thrown, ...located },
      seen: identify({ ...thrown, ...located }),
    }
  }

  return async (request: Request, socket: string) => {
    if (!(Number(request.headers.get("content-length") ?? Infinity) <= LARGEST)) return answer(413)
    const body = (await request.json().catch(() => null)) as Json
    const parsed = Batch.safeParse(clean(body))
    if (!parsed.success) return answer(400)
    const batch = parsed.data

    const [project] = await db.select().from(projects).where(eq(projects.key, batch.key))
    if (!project) return answer(401)

    const origin = request.headers.get("origin") ?? ""
    const host = URL.canParse(origin) ? new URL(origin).hostname : ""
    const isAllowed =
      !project.domains.length ||
      isLocal(host) ||
      project.domains.some((domain) => host === domain || host.endsWith(`.${domain}`))
    if (!isAllowed) return answer(403)

    const time = now()
    const address = clientAddress(request, socket, proxies)
    if (isIgnoredAddress(project.ignored, address)) return answer(200)
    if (isTooMuch(`${project.id} ${address}`, batch.events.length, time.getTime()))
      return answer(429)

    const agent = request.headers.get("user-agent") ?? ""
    const { bot, ...system } = describeAgent(agent)
    const anonymous = batch.device
      ? ids.device(batch.device)
      : await ids.day(dateIn(project.timeZone, time), project.id, address, agent)
    const context = {
      projectId: project.id,
      visitId: batch.visit,
      traffic:
        bot || batch.automated
          ? "bot"
          : batch.development || isLocal(host)
            ? "development"
            : "real",
      source: batch.source,
      campaign: batch.campaign,
      country: countryOf(address),
      version: batch.version,
      ...system,
    } as const
    const seen: (Seen | undefined)[] = []
    const rows: Omit<typeof events.$inferInsert, "personId" | "identity">[] = []
    for (const { ago, seconds, properties, path, name } of batch.events) {
      if (isIgnoredPath(project.ignored, path)) continue
      const at = new Date(time.getTime() - Math.min(ago, OLDEST))
      const sent = fit(properties)
      const failure =
        name === "error" ? await describeError(project.id, batch.version, sent) : undefined
      const isCounted =
        failure && context.traffic === "real" && !isTooManyErrors(project.id, 1, time.getTime())
      seen.push(isCounted ? { ...failure.seen, at } : undefined)
      rows.push({
        ...context,
        name,
        at,
        path: tidyPath(path),
        seconds: Math.round(seconds),
        properties: failure?.properties ?? sent,
      })
    }

    await db.transaction(async (tx) => {
      const [first] = await tx
        .insert(batches)
        .values({ projectId: project.id, id: batch.id, receivedAt: time })
        .onConflictDoNothing()
        .returning()
      if (!first) return

      await lockPerson(tx, project.id, batch.visit)
      const [known] = await tx
        .select({ id: events.personId })
        .from(events)
        .where(
          and(
            eq(events.projectId, project.id),
            eq(events.visitId, batch.visit),
            eq(events.identity, "user"),
          ),
        )
        .limit(1)
      const user = batch.user?.id ?? known?.id
      const person = user ?? anonymous
      const identity: (typeof events.$inferInsert)["identity"] = user
        ? "user"
        : batch.device
          ? "device"
          : "day"
      for (const id of [...new Set([anonymous, person])].toSorted())
        await lockPerson(tx, project.id, id)

      if (rows.length && batch.version && context.traffic === "real")
        await tx
          .insert(releases)
          .values({ projectId: project.id, version: batch.version, firstSeenAt: time })
          .onConflictDoNothing()

      const failures = new Map(seen.flatMap((one) => (one ? [[one.fingerprint, one]] : [])))
      const issueIds = new Map<string, number>()
      for (const fingerprint of [...failures.keys()].toSorted())
        issueIds.set(
          fingerprint,
          await recordIssue(tx, project, batch.version, failures.get(fingerprint)!),
        )

      const changed = new Map<string, Span[]>([[person, rows.map(spanOf)]])
      if (batch.user) {
        const moved = await tx
          .update(events)
          .set({ personId: person, identity: "user" })
          .where(
            and(
              eq(events.projectId, project.id),
              eq(events.personId, anonymous),
              batch.device ? undefined : eq(events.visitId, batch.visit),
            ),
          )
          .returning({ at: events.at, seconds: events.seconds })
        const spans = moved.map(spanOf)
        changed.get(person)!.push(...spans)
        changed.set(anonymous, spans)
        if (batch.user.properties)
          await tx
            .insert(people)
            .values({
              projectId: project.id,
              id: person,
              properties: fit(batch.user.properties),
              updatedAt: time,
            })
            .onConflictDoUpdate({
              target: [people.projectId, people.id],
              set: {
                properties: sql`${people.properties} || excluded.properties`,
                updatedAt: time,
              },
            })
      }

      if (rows.length)
        await tx.insert(events).values(
          rows.map((row, i) => ({
            ...row,
            personId: person,
            identity,
            issueId: seen[i] && issueIds.get(seen[i].fingerprint),
          })),
        )
      for (const [id, spans] of changed)
        if (spans.length) await rebuildSessions(tx, project.id, id, joined(spans))
    })
    return answer(200)
  }
}
