import { implement } from "@orpc/server"

import { contract } from "@openanalytics/contract"

import type { Access } from "./access/access.ts"
import type { Auth } from "./access/auth.ts"
import type { Db } from "./db/connect.ts"

export type Context = {
  db: Db
  auth: Auth
  url: string
  now: () => Date
  access: Access | null
}

export const api = implement(contract).$context<Context>()
