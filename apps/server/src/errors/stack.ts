const CHROME = /^\s*at (?:async )?(?:(.*?) \()?(\S+?):(\d+):(\d+)\)?$/
const OTHERS = /^(?:(.*?)@)?(\S+?):(\d+):(\d+)$/
const MOST_FRAMES = 50

export type Place = { function: string; file: string; line: number; column: number }

const pathOf = (address: string) => {
  if (!URL.canParse(address)) return address
  const { protocol, pathname } = new URL(address)
  return protocol.startsWith("http") ? pathname : address
}

export function parseStack(stack: string): Place[] {
  return stack
    .split("\n")
    .flatMap((text) => {
      const found = CHROME.exec(text) ?? OTHERS.exec(text)
      if (!found) return []
      const [, name = "", address, line, column] = found
      return [{ function: name, file: pathOf(address), line: Number(line), column: Number(column) }]
    })
    .slice(0, MOST_FRAMES)
}
