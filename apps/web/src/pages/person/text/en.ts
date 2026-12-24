export const en = {
  back: "All people",
  firstSeen: "First seen",
  lastSeen: "Last seen",
  sessions: "Sessions",
  errors: "Errors",
  source: "First came from",
  place: "Where and with what",
  properties: "Properties",
  delete: "Delete",
  deleteTitle: "Delete this person?",
  deleteBody:
    "Their visits, events and errors are deleted for good, and the numbers of past days go down.",
  earlier: "Show earlier sessions",
  nothing: "Nothing but the visit itself was recorded",
  cut: (count: string) => `The first ${count} of this session`,
  from: (source: string) => `from ${source}`,
}
