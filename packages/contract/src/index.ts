import {
  cancelInvitation,
  createToken,
  invite,
  me,
  members,
  removeMember,
  revokeToken,
  setup,
  tokens,
  updateMember,
} from "./access.ts"
import { breakdown, online, overview, speed } from "./analytics.ts"
import { error, errors, updateError, uploadSourceMap } from "./errors.ts"
import { describe, describeEvent, events, sql } from "./events.ts"
import { funnel, paths, retention, trend } from "./explore.ts"
import { deleteGroup, deletePerson, groups, people, person, saveGroup } from "./people.ts"
import {
  checkInstall,
  createProject,
  deleteProject,
  projects,
  testWebhook,
  updateProject,
} from "./projects.ts"

export const tools = {
  projects,
  createProject,
  updateProject,
  checkInstall,
  overview,
  breakdown,
  online,
  speed,
  errors,
  error,
  updateError,
  trend,
  funnel,
  retention,
  paths,
  people,
  person,
  groups,
  saveGroup,
  events,
  describe,
  describeEvent,
  sql,
}

export const contract = {
  ...tools,
  uploadSourceMap,
  testWebhook,
  deleteProject,
  deletePerson,
  deleteGroup,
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
}

export { type Member, type Role, roles, type Token } from "./access.ts"
export type { Breakdown, Metrics } from "./analytics.ts"
export { type Frame, type Issue, type Status, statuses } from "./errors.ts"
export { type EventType, type Received, type Traffic, traffics } from "./events.ts"
export { measures, type Split, splits, units } from "./explore.ts"
export type { Group, Occurrence, Person, Selection } from "./people.ts"
export { keepings, type Project } from "./projects.ts"
export {
  Filters,
  type MetricId,
  metrics,
  type Period,
  periods,
  properties,
  type Property,
  Scope,
} from "./scope.ts"
