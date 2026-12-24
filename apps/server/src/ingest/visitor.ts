import Bowser from "bowser"
import { isbot } from "isbot"
import { type CountryResponse, open } from "maxmind"
import { BlockList, isIP } from "node:net"

import type { Db } from "../db/connect.ts"
import { secret } from "../db/secrets.ts"

type DbIp = CountryResponse & { country_code?: string }

const short: Record<string, string> = {
  "Microsoft Edge": "Edge",
  "Samsung Internet for Android": "Samsung Internet",
  "Chrome OS": "ChromeOS",
}
const nameOf = (name = "") => short[name] ?? name
const capital = (word = "") => word.slice(0, 1).toUpperCase() + word.slice(1)

export function describeAgent(agent: string) {
  const { browser, os, platform } = agent ? Bowser.parse(agent) : {}
  return {
    bot: !agent || isbot(agent),
    browser: nameOf(browser?.name),
    os: nameOf(os?.name),
    device: capital(platform?.type),
  }
}

export async function countryLookup() {
  const file = Bun.fileURLToPath(
    import.meta.resolve("@ip-location-db/dbip-country-mmdb/dbip-country.mmdb"),
  )
  const reader = await open<DbIp>(file)
  return (ip: string) => {
    try {
      return reader.get(ip)?.country_code ?? ""
    } catch {
      return ""
    }
  }
}

const hash = (...parts: string[]) =>
  new Bun.CryptoHasher("sha256").update(JSON.stringify(parts)).digest("base64url").slice(0, 16)

export function visitorIds(db: Db) {
  let today = { name: "", value: Promise.resolve("") }
  return {
    device: (id: string) => `device_${hash(id)}`,
    async day(day: string, ...about: string[]) {
      const name = `visitors ${day}`
      if (today.name !== name) today = { name, value: secret(db, name) }
      return `day_${hash(await today.value, ...about)}`
    },
  }
}

const plain = (address: string) => address.replace(/^::ffff:(?=\d+\.)/i, "")

const family = (address: string) => (isIP(address) === 6 ? "ipv6" : "ipv4")

export function isIgnoredAddress(ignored: string[], address: string) {
  const list = new BlockList()
  for (const entry of ignored.filter((one) => !one.startsWith("/"))) {
    const [network, bits] = entry.split("/")
    if (bits) list.addSubnet(network, Number(bits), family(network))
    else list.addAddress(network, family(network))
  }
  return isIP(address) !== 0 && list.check(address, family(address))
}

export const isIgnoredPath = (ignored: string[], path: string) =>
  ignored.some(
    (entry) => entry.startsWith("/") && `${path}/`.startsWith(entry.replace(/\/*$/, "/")),
  )

export type Proxies = { count: number; header?: string }

export function clientAddress(request: Request, socket: string, { count, header }: Proxies) {
  if (header) return plain(request.headers.get(header)?.trim() || socket)
  if (!count) return plain(socket)
  const hops = (request.headers.get("x-forwarded-for") ?? "").split(",").map((hop) => hop.trim())
  return plain(hops.at(-count) || socket)
}
