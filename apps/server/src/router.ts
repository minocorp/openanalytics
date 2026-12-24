import {
  cancelInvitation,
  invite,
  me,
  members,
  removeMember,
  updateMember,
} from "./access/members.ts"
import { createToken, revokeToken, setup, tokens } from "./access/tokens.ts"
import { breakdown } from "./analytics/breakdown.ts"
import { funnel } from "./analytics/funnel.ts"
import { online } from "./analytics/online.ts"
import { overview } from "./analytics/overview.ts"
import { paths } from "./analytics/paths.ts"
import { retention } from "./analytics/retention.ts"
import { speed } from "./analytics/speed.ts"
import { trend } from "./analytics/trend.ts"
import { api } from "./context.ts"
import { error, errors, updateError } from "./errors/errors.ts"
import { uploadSourceMap } from "./errors/source-maps.ts"
import { describe, describeEvent } from "./events/describe.ts"
import { events } from "./events/events.ts"
import { sql } from "./events/sql.ts"
import { deleteGroup, groups, saveGroup } from "./people/groups.ts"
import { deletePerson, people, person } from "./people/people.ts"
import {
  checkInstall,
  createProject,
  deleteProject,
  projects,
  testWebhook,
  updateProject,
} from "./projects/projects.ts"

export const router = api.router({
  projects,
  createProject,
  updateProject,
  deleteProject,
  checkInstall,
  testWebhook,
  overview,
  breakdown,
  online,
  speed,
  errors,
  error,
  updateError,
  uploadSourceMap,
  trend,
  funnel,
  retention,
  paths,
  people,
  person,
  deletePerson,
  groups,
  saveGroup,
  deleteGroup,
  events,
  describe,
  describeEvent,
  sql,
  me,
  members,
  invite,
  cancelInvitation,
  updateMember,
  removeMember,
  setup,
  tokens,
  createToken,
  revokeToken,
})
