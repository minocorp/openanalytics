import { oc } from "@orpc/contract"
import { z } from "zod"

import { ProjectId } from "./scope.ts"

const timeZone = z
  .string()
  .refine(isTimeZone, "Not a time zone")
  .describe("A name like Asia/Seoul. Days start at its midnight.")

function isTimeZone(name: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: name })
    return true
  } catch {
    return false
  }
}

const domains = z
  .array(z.hostname())
  .max(20)
  .describe("Where the site is, like example.com. Leave empty to accept any.")

export const keepings = [90, 365, 730] as const

const Settings = z.object({
  name: z.string().trim().min(1).max(100),
  timeZone,
  domains,
  ignored: z
    .array(
      z.union([z.string().max(200).startsWith("/"), z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()]),
    )
    .max(100)
    .describe("Addresses like 203.0.113.7 or 203.0.113.0/24, and paths like /admin, not to count"),
  webhook: z
    .url({ protocol: /^https?$/ })
    .nullable()
    .describe("Gets a message about new and returned errors. Discord, Slack or your own"),
  keepDays: z.literal(keepings).nullable().describe("Older visits are deleted. Null keeps all"),
})

const Project = z.object({
  id: z.string(),
  name: z.string(),
  timeZone: z.string(),
  domains: z.array(z.string()).describe("Only these and their subdomains may send events"),
  ignored: z.array(z.string()),
  webhook: z.string().nullable().describe("Null as well when you may only read"),
  keepDays: z.number().nullable(),
  key: z.string().describe("Goes into the site and is public"),
  snippet: z.string().describe("Put this in the head of every page"),
})
export type Project = z.infer<typeof Project>

export const projects = oc
  .route({ method: "GET", path: "/projects", description: "Every project you may see." })
  .output(z.object({ projects: z.array(Project) }))

export const createProject = oc
  .route({
    method: "POST",
    path: "/projects",
    description: "Creates a project. Then put its snippet in the site and call checkInstall.",
  })
  .input(
    Settings.pick({ name: true }).extend({
      timeZone: timeZone.default("UTC"),
      domains: domains.default([]),
    }),
  )
  .output(Project)

export const updateProject = oc
  .route({
    method: "PATCH",
    path: "/projects/{project}",
    description: "Changes a project's settings. What is left out stays as it is.",
  })
  .input(Settings.partial().extend({ project: ProjectId }))
  .output(Project)

export const deleteProject = oc
  .route({
    method: "DELETE",
    path: "/projects/{project}",
    description: "Deletes a project with everything it collected.",
  })
  .input(z.object({ project: ProjectId }))
  .output(z.object({ id: z.string() }))

export const testWebhook = oc
  .route({
    method: "POST",
    path: "/projects/{project}/webhook",
    description: "Sends a test message to the webhook.",
  })
  .input(z.object({ project: ProjectId }))
  .output(z.object({ ok: z.boolean(), answer: z.string() }))

export const checkInstall = oc
  .route({
    method: "GET",
    path: "/projects/{project}/install",
    description:
      "Whether events are arriving, with the last one. Visits on localhost show up here too.",
  })
  .input(z.object({ project: ProjectId }))
  .output(
    z.object({
      receiving: z.boolean(),
      lastEvent: z
        .object({
          name: z.string(),
          path: z.string(),
          at: z.iso.datetime(),
          traffic: z
            .enum(["real", "bot", "development"])
            .describe("Only real visits are in the numbers"),
        })
        .nullable(),
      snippet: z.string(),
    }),
  )
