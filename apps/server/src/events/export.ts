import { ORPCError } from "@orpc/server"
import { Readable } from "node:stream"
import { escapeLiteral } from "pg"
import { to as copyTo } from "pg-copy-streams"

import { projectOf } from "../access/access.ts"
import type { Context } from "../context.ts"

const COLUMNS = `at, name, person_id, identity, visit_id, path, seconds, properties, issue_id,
  traffic, source, campaign, country, browser, os, device, version`

export async function exportEvents(context: Context, id: string) {
  try {
    const project = await projectOf(context, id)
    const client = await context.db.$client.connect()
    const rows = client.query(
      copyTo(
        `copy (select ${COLUMNS} from events where project_id = ${escapeLiteral(project.id)} order by at)
          to stdout with (format csv, header)`,
      ),
    )
    rows.once("close", () => client.release(!rows.readableEnded))
    return new Response(Readable.toWeb(rows) as unknown as ReadableStream, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${project.id}-events.csv"`,
      },
    })
  } catch (error) {
    if (error instanceof ORPCError) return Response.json(error.toJSON(), { status: error.status })
    throw error
  }
}
