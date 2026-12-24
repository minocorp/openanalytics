import { sql } from "drizzle-orm"
import {
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

export * from "./auth-schema.ts"

import type { Selection } from "@openanalytics/contract"

import { user } from "./auth-schema.ts"

type Json = Record<string, unknown>
type Location = { function: string; file: string; line: number }

const bytes = customType<{ data: Uint8Array }>({ dataType: () => "bytea" })

const time = () => timestamp({ withTimezone: true })
const projectId = () =>
  text()
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" })

const context = () => ({
  identity: text({ enum: ["day", "device", "user"] }).notNull(),
  traffic: text({ enum: ["real", "bot", "development"] }).notNull(),
  source: text().notNull(),
  campaign: text().notNull(),
  country: text().notNull(),
  browser: text().notNull(),
  os: text().notNull(),
  device: text().notNull(),
  version: text().notNull(),
})

export const projects = pgTable("projects", {
  id: text().primaryKey(),
  name: text().notNull(),
  key: text().notNull().unique(),
  domains: text().array().notNull(),
  timeZone: text().notNull(),
  ignored: text().array().notNull().default([]),
  webhook: text(),
  keepDays: integer(),
  createdAt: time().notNull().defaultNow(),
})

export const issues = pgTable(
  "issues",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    projectId: projectId(),
    fingerprint: text().notNull(),
    type: text().notNull(),
    message: text().notNull(),
    location: jsonb().$type<Location>(),
    status: text({ enum: ["open", "resolved", "ignored"] })
      .notNull()
      .default("open"),
    resolvedIn: text(),
    resolvedAt: time(),
    returnedAt: time(),
    alert: text({ enum: ["new", "returned"] }),
    firstSeenAt: time().notNull(),
    lastSeenAt: time().notNull(),
    firstVersion: text().notNull(),
    lastVersion: text().notNull(),
  },
  (table) => [
    uniqueIndex().on(table.projectId, table.fingerprint),
    index()
      .on(table.projectId)
      .where(sql`${table.alert} is not null`),
  ],
)

export const events = pgTable(
  "events",
  {
    projectId: projectId(),
    personId: text().notNull(),
    visitId: uuid().notNull(),
    at: time().notNull(),
    name: text().notNull(),
    path: text().notNull(),
    seconds: integer().notNull(),
    properties: jsonb().$type<Json>().notNull(),
    issueId: integer().references(() => issues.id, { onDelete: "set null" }),
    ...context(),
  },
  (table) => [
    index().on(table.projectId, table.at),
    index().on(table.projectId, table.name, table.at),
    index()
      .on(table.issueId, table.at)
      .where(sql`${table.issueId} is not null`),
    index().on(table.projectId, table.personId, table.at),
    index().on(table.projectId, table.visitId),
  ],
)

export const sessions = pgTable(
  "sessions",
  {
    projectId: projectId(),
    personId: text().notNull(),
    startedAt: time().notNull(),
    endedAt: time().notNull(),
    seconds: integer().notNull(),
    views: integer().notNull(),
    actions: integer().notNull(),
    errors: integer().notNull(),
    pages: text().array().notNull(),
    entryPage: text().notNull(),
    exitPage: text().notNull(),
    ...context(),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.personId, table.startedAt] }),
    index().on(table.projectId, table.startedAt),
  ],
)

export const people = pgTable(
  "people",
  {
    projectId: projectId(),
    id: text().notNull(),
    properties: jsonb().$type<Json>().notNull(),
    updatedAt: time().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.id] })],
)

export const releases = pgTable(
  "releases",
  {
    projectId: projectId(),
    version: text().notNull(),
    firstSeenAt: time().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.version] })],
)

export const sourceMaps = pgTable(
  "source_maps",
  {
    projectId: projectId(),
    file: text().notNull(),
    version: text().notNull(),
    content: bytes().notNull(),
    uploadedAt: time().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.file, table.version] })],
)

export const groups = pgTable(
  "groups",
  {
    projectId: projectId(),
    id: text().notNull(),
    name: text().notNull(),
    selection: jsonb().$type<Selection>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.id] })],
)

export const eventTypes = pgTable(
  "event_types",
  {
    projectId: projectId(),
    name: text().notNull(),
    description: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.name] })],
)

export const readers = pgTable("readers", {
  pid: integer().primaryKey(),
  projectId: projectId(),
})

export const invitations = pgTable("invitations", {
  id: text().primaryKey(),
  code: text().notNull().unique(),
  role: text({ enum: ["admin", "viewer"] }).notNull(),
  createdBy: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  expiresAt: time().notNull(),
})

export const batches = pgTable(
  "batches",
  {
    projectId: projectId(),
    id: uuid().notNull(),
    receivedAt: time().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.id] }), index().on(table.receivedAt)],
)

export const secrets = pgTable("secrets", {
  name: text().primaryKey(),
  value: text().notNull(),
  createdAt: time().notNull().defaultNow(),
})
