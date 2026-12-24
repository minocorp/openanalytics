import preview from "#.storybook/preview"

const groups = {
  "Paper: what things lie on": {
    desk: "The page itself",
    paper: "Cards, controls, popups",
    float: "Popups",
    wash: "Under the pointer, or open",
    press: "Pressed, selected, or waiting for content",
  },
  "Ink: what is written": {
    ink: "Text and numbers, the primary button",
    "ink-soft": "Labels, axes, explanations. Nothing is lighter than this",
    rule: "Edges and dividers. Decoration only",
    edge: "Edges of buttons and popups",
    "rule-strong": "Edges of what is typed in or checked",
  },
  "Pen: where you are": {
    pen: "Focus, the current tab, checked boxes, your own events",
    "pen-wash": "Filters that are on, bars behind text",
  },
  "Verdicts: always next to a word or a sign": {
    bad: "Errors, numbers that got worse, deleting",
    "bad-wash": "Behind bad",
    good: "Numbers that got better, fixed issues",
    "good-wash": "Behind good",
    caution: "Small samples, late data",
    "caution-wash": "Behind caution",
  },
  "Series: in this order": {
    "series-1": "First, and the only one when there is one",
    "series-2": "Second",
    "series-3": "Third",
    "series-4": "Fourth",
    "series-5": "Fifth and last",
    "series-other": "Everything else, and the previous period",
  },
  "Heat: retention in steps of 20%": {
    "heat-1": "Under 20%",
    "heat-2": "20% and up",
    "heat-3": "40% and up",
    "heat-4": "60% and up",
    "heat-5": "80% and up",
  },
}

const type = {
  "text-2xl font-semibold tracking-tight": "The numbers in Metrics, nowhere else",
  "text-xl font-semibold tracking-tight": "Page titles",
  "text-base font-semibold": "Dialog titles",
  "text-sm font-semibold": "Card titles",
  "text-sm": "Everything by default",
  "text-xs": "Badges, axes, help under a field",
  "font-mono": "Names as they are in code: events, files, IDs",
}

const meta = preview.meta({ title: "Tokens" })

export const Colors = meta.story({
  render: () => (
    <div className="grid gap-6 md:grid-cols-2">
      {Object.entries(groups).map(([group, colors]) => (
        <section key={group}>
          <h2 className="mb-2 font-semibold">{group}</h2>
          <ul className="grid gap-1.5">
            {Object.entries(colors).map(([name, usage]) => (
              <li key={name} className="grid grid-cols-[48px_110px_1fr] items-center gap-3">
                <span
                  className="h-8 rounded-md border"
                  style={{ background: `var(--color-${name})` }}
                />
                <code className="font-mono">{name}</code>
                <span className="text-ink-soft">{usage}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
})

export const Type = meta.story({
  render: () => (
    <ul className="grid gap-5">
      {Object.entries(type).map(([className, usage]) => (
        <li key={className}>
          <div className={className}>2,351 visitors, 0O 1lI checkout_started</div>
          <div className="text-xs text-ink-soft">
            {className}. {usage}
          </div>
        </li>
      ))}
    </ul>
  ),
})

export const Shape = meta.story({
  render: () => (
    <div className="flex flex-wrap gap-6">
      {[
        ["rounded-sm", "Marks inside a control"],
        ["rounded-md", "Controls"],
        ["rounded-lg", "Sheets, cards and dialogs"],
        ["rounded-lg shadow-md", "Only what floats"],
      ].map(([className, usage]) => (
        <div key={className} className="w-40">
          <div className={`mb-2 h-16 border border-rule-strong bg-paper ${className}`} />
          <code className="font-mono">{className}</code>
          <div className="text-xs text-ink-soft">{usage}</div>
        </div>
      ))}
    </div>
  ),
})
