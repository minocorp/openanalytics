import { globSync, readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"

const css = readFileSync(new URL("globals.css", import.meta.url), "utf8")
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+): light-dark\(oklch\(([\d. ]+)\), oklch\(([\d. ]+)\)\)/g)].map(
    ([, name, light, dark]) => [name, { light: linear(light), dark: linear(dark) }],
  ),
)

function linear(oklch: string) {
  const [L, C, H] = oklch.split(" ").map(Number)
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const luminance = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function contrast(a: number[], b: number[]) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

const grounds = ["desk", "paper", "float", "wash", "press"]
const pairs: [string, string[], number][] = [
  ["ink", [...grounds, "pen-wash", "heat-1", "heat-2", "heat-3", "heat-4", "heat-5"], 4.5],
  ["ink-soft", [...grounds, "pen-wash"], 4.5],
  ["paper", ["ink", "pen"], 4.5],
  ["bad", ["desk", "paper", "float", "wash", "bad-wash"], 4.5],
  ["good", ["desk", "paper", "wash", "good-wash"], 4.5],
  ["caution", ["desk", "paper", "wash", "caution-wash"], 4.5],
  ["pen", ["desk", "paper", "float", "wash", "press", "pen-wash"], 3],
  ["rule-strong", ["desk", "paper", "float"], 3],
]

describe.each(["light", "dark"] as const)("%s", (theme) => {
  test.each(pairs.flatMap(([on, under, min]) => under.map((ground) => [on, ground, min] as const)))(
    "%s on %s has a contrast of %d",
    (on, ground, min) => {
      expect(contrast(tokens[on][theme], tokens[ground][theme])).toBeGreaterThanOrEqual(min)
    },
  )

  test.each(Object.keys(tokens))("%s can be shown on any screen", (name) => {
    for (const channel of tokens[name][theme]) {
      expect(channel).toBeGreaterThan(-0.002)
      expect(channel).toBeLessThan(1.002)
    }
  })
})

test("greys have no hue, because a colour here always says something", () => {
  for (const name of [...grounds, "ink", "ink-soft", "rule", "edge", "rule-strong", "series-other"])
    expect(css).toMatch(
      new RegExp(`--color-${name}: light-dark\\(oklch\\([\\d.]+ 0 0\\), oklch\\([\\d.]+ 0 0\\)\\)`),
    )
})

const files = globSync([
  `${import.meta.dirname}/../components/*.tsx`,
  `${import.meta.dirname}/../../../../apps/web/src/**/*.tsx`,
])

test("nothing is decorated", () => {
  const decoration =
    /gradient|backdrop-|blur|border-[lrse]-\d|uppercase|tracking-wide|animate-(?!spin)/
  for (const file of files) {
    const classes = readFileSync(file, "utf8").match(/"[^"\n]*"/g) ?? []
    expect(
      classes.filter((c) => decoration.test(c)),
      file,
    ).toEqual([])
  }
})

test("components use only our tokens", () => {
  const foreign =
    /\bdark:|#[0-9a-f]{3,8}\b|-(foreground|background|muted|destructive|popover|accent|secondary|input|ring|chart-\d)\b/
  for (const file of files) {
    const classes = readFileSync(file, "utf8").match(/"[^"\n]*"/g) ?? []
    expect(
      classes.filter((c) => !c.startsWith('"@') && foreign.test(c)),
      file,
    ).toEqual([])
  }
})
