import { oc } from "@orpc/contract"
import { z } from "zod"

import { About, Action, properties, Scope, Within } from "./scope.ts"

export const splits = properties.filter(
  (property) => property !== "page" && property !== "entry_page" && property !== "exit_page",
)
export type Split = (typeof splits)[number]

const split = z
  .enum(splits)
  .optional()
  .describe("Splits into the five most common values and the rest, which has the value null")

export const units = ["hour", "day", "week"] as const
export const measures = ["people", "times", "sum", "average"] as const

export const trend = oc
  .route({
    method: "GET",
    path: "/projects/{project}/trend",
    description: "How often pages were seen or events happened over time.",
  })
  .input(
    Scope.extend({
      actions: z.array(Action).min(1).max(5),
      measure: z.enum(measures).default("people"),
      property: z
        .string()
        .optional()
        .describe("The numeric property to add up. Needed for sum and average"),
      unit: z.enum(units).default("day"),
      by: split,
    })
      .refine(({ measure, property }) => property || !["sum", "average"].includes(measure), {
        path: ["property"],
        message: "Say which property to add up",
      })
      .refine(({ actions, by }) => !by || actions.length === 1, {
        path: ["by"],
        message: "Only one action can be split",
      }),
  )
  .output(
    About.extend({
      times: z
        .array(z.string())
        .describe("When each point starts: a date, or a moment when the unit is an hour"),
      series: z.array(
        z.object({
          action: Action,
          value: z.string().nullable().optional(),
          total: z.number().nullable().describe("Over the whole period. People count once"),
          points: z.array(z.number().nullable()),
        }),
      ),
    }),
  )

export const funnel = oc
  .route({
    method: "GET",
    path: "/projects/{project}/funnel",
    description:
      "How many people did one thing after another. Other things may happen in between. The filters choose the sessions in which the first step happened.",
  })
  .input(
    Scope.extend({
      steps: z.array(Action).min(2).max(8),
      within: Within,
      by: split,
    }),
  )
  .output(
    About.extend({
      steps: z.array(Action),
      series: z
        .array(
          z.object({
            value: z.string().nullable().optional(),
            people: z.array(z.number()).describe("How many reached each step"),
            seconds: z
              .array(z.number().nullable())
              .describe("The median time from the step before. Null for the first step"),
          }),
        )
        .describe("Everyone first, then each value when it is split"),
    }),
  )

export const retention = oc
  .route({
    method: "GET",
    path: "/projects/{project}/retention",
    description:
      "How many people came back, by when they first came. Counts by day for 7 days, otherwise by week. Visitors who are not signed in count only when the site remembers them.",
  })
  .input(
    Scope.extend({
      first: Action.optional().describe("What they did first. Any visit when left out"),
      back: Action.optional().describe("What counts as coming back. Any visit when left out"),
    }),
  )
  .output(
    About.extend({
      unit: z.enum(["day", "week"]),
      cohorts: z.array(
        z.object({
          from: z.iso.date(),
          people: z.number(),
          returned: z
            .array(z.number().nullable())
            .describe("How many came back 1, 2, 3… units later. Null while that is in progress"),
        }),
      ),
    }),
  )

const Step = z.object({
  action: Action.nullable().describe("Null when the session started or ended there"),
  times: z.number(),
  people: z.number(),
})

export const paths = oc
  .route({
    method: "GET",
    path: "/projects/{project}/paths",
    description:
      "What people did right before and right after something, in the same session. Counts pages and the events the site reports itself.",
  })
  .input(Scope.extend({ action: Action, limit: z.number().int().min(1).max(100).default(20) }))
  .output(
    About.extend({
      times: z.number(),
      people: z.number(),
      before: z.array(Step),
      after: z.array(Step),
    }),
  )
