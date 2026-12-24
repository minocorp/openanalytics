export function recent<Value>(most: number) {
  const kept = new Map<string, Value>()
  return {
    async get(key: string, make: () => Promise<Value>) {
      const value = kept.has(key) ? kept.get(key)! : await make()
      kept.delete(key)
      kept.set(key, value)
      if (kept.size > most) kept.delete(kept.keys().next().value!)
      return value
    },
    forget(start: string) {
      for (const key of kept.keys()) if (key.startsWith(start)) kept.delete(key)
    },
  }
}
