export const en = {
  title: "Errors",
  statuses: { open: "Open", resolved: "Resolved", ignored: "Ignored" },
  error: "Error",
  days: "Each day",
  times: "Times",
  people: "People",
  versions: "Versions",
  lastSeen: "Last seen",
  daily: (times: string) => `${times} times, on each day`,
  returned: "Returned",
  none: {
    open: "No open errors in this period",
    resolved: "No resolved errors in this period",
    ignored: "No ignored errors in this period",
  },
  top: (count: string, total: string) => `The ${count} that hit most people, of ${total}`,
}
