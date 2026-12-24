export const en = {
  how: "Put this in the head of every page.",
  waiting: "Waiting for the first event",
  receiving: "Events are arriving",
  last: (path: string, when: string) => `The last one came from ${path}, ${when}.`,
  development:
    "The last one came from a development address. Only visits to the real site are in the numbers.",
  bot: "The last one came from a bot. Only visits by people are in the numbers.",
}
