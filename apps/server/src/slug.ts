const slug = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export async function withFreeId<Row>(
  name: string,
  fallback: string,
  insert: (id: string) => Promise<Row | undefined>,
) {
  const id = slug(name) || fallback
  for (let number = 1; ; number++) {
    const row = await insert(number === 1 ? id : `${id}-${number}`)
    if (row) return row
  }
}
