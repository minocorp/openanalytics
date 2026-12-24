export const en = {
  title: "Overview",
  online: (count: string) => `${count} online now`,
  copy: "Copy for an agent",
  metrics: {
    visitors: "Visitors",
    active_users: "Active users",
    sessions: "Sessions",
    bounce_rate: "Bounce rate",
    session_time: "Time per session",
    error_free_sessions: "Error-free sessions",
  },
  before: "Period before",
  released: (version: string) => `${version} released`,
  note: (from: string, to: string, timeZone: string) =>
    `${from} to ${to}, ${timeZone}. Today is still in progress.`,
  oncePerDay: "Visitors who are not signed in count once per day.",
  tabs: {
    page: "Pages",
    entry_page: "Entry pages",
    exit_page: "Exit pages",
    source: "Sources",
    campaign: "Campaigns",
    country: "Countries",
    browser: "Browsers",
    os: "OS",
    device: "Devices",
    version: "Versions",
  },
  notCause: "Lines that move together do not show that one caused the other.",
  moreErrors:
    "↓ marks where sessions with errors are at least twice as common as in the rest, more than chance explains.",
  nothing: "Nothing in this period",
  nobody: "Nobody matches these filters",
  nobodyBody: "Remove a filter or choose a longer period.",
  noVisits: "No visits yet",
  small:
    "With fewer than 30 people, changes and rates say little, so the earlier number is shown instead.",
}
