export function hostOf(site: string) {
  const address = site.includes("://") ? site : `https://${site}`
  return URL.canParse(address) ? new URL(address).hostname.replace(/^www\./, "") : site
}
