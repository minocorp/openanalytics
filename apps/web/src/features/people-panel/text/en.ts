export const en = {
  title: (count: string) => (count === "1" ? "1 person" : `${count} people`),
  showing: (count: string) => `The ${count} seen most recently`,
  seeAll: "Open them on the People page",
  sessions: (count: string) => (count === "1" ? "1 session" : `${count} sessions`),
  empty: "Nobody matches these filters",
  emptyBody: "Remove a filter or choose a longer period.",
}
