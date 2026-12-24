#!/usr/bin/env bun
import { createORPCClient } from "@orpc/client"
import { OpenAPILink } from "@orpc/openapi-client/fetch"
import type { z } from "zod"

import { contract, tools } from "@openanalytics/contract"

import { describeOptions, readInput } from "./options.ts"
import { UPLOAD, upload } from "./upload.ts"

type Run = (input: unknown) => Promise<unknown>

const { OPENANALYTICS_URL: url, OPENANALYTICS_TOKEN: token } = process.env
const [name = "help", ...args] = process.argv.slice(2)

const commands = Object.entries(tools).map(([command, { "~orpc": operation }]) => ({
  command,
  description: operation.route.description,
  schema: operation.inputSchema as z.ZodType | undefined,
}))

commands.push({ command: "upload", ...UPLOAD })

const help = () => `openanalytics <command> [options]

${commands.map(({ command, description }) => `  ${command.padEnd(16)}${description}`).join("\n")}

openanalytics <command> --help shows its options.
OPENANALYTICS_URL is the address of the server, OPENANALYTICS_TOKEN a token from its settings page.
Answers are JSON.`

async function main() {
  if (["help", "--help", "-h"].includes(name)) return help()
  const chosen = commands.find(({ command }) => command === name)
  if (!chosen) throw new Error(`There is no command "${name}"\n\n${help()}`)
  if (args.includes("--help") || args.includes("-h"))
    return [chosen.description, "", ...describeOptions(chosen.schema)].join("\n")

  const input = readInput(chosen.schema, args)
  if (!url || !token) throw new Error("Set OPENANALYTICS_URL and OPENANALYTICS_TOKEN")
  const link = new OpenAPILink(contract, {
    url: new URL("/api", url).href,
    headers: { authorization: `Bearer ${token}` },
  })
  const client = createORPCClient<Record<string, Run>>(link)
  const answer = name === "upload" ? upload(client.uploadSourceMap, input) : client[name](input)
  return JSON.stringify(await answer, null, process.stdout.isTTY ? 2 : 0)
}

try {
  console.log(await main())
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
