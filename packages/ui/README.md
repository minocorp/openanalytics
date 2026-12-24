# @openanalytics/ui

The OpenAnalytics design system. Behavior comes from [Base UI](https://base-ui.com), everything you see is ours.

```bash
bun run storybook   # http://localhost:6007
bun run test        # draws every story in light and dark, uses it, and checks accessibility
```

The first time, `bunx playwright install chromium-headless-shell` gets the browser for the tests.

## Paper, ink and pen

Sheets of paper lie on a desk. Text is ink, lines are rules. The pen marks **data, where you are, and our logo.** Nothing else is blue.

| Token | Used for |
|---|---|
| `desk`, `paper` | The page, and what lies on it |
| `float` | Popups. In the dark a shadow cannot be seen, so there they are lighter than `paper` |
| `wash`, `press` | Under the pointer or open, and pressed or selected |
| `ink`, `ink-soft` | Text, and labels. Nothing is lighter than `ink-soft` |
| `rule`, `edge` | Dividers and cards, and edges of buttons, pickers and popups |
| `rule-strong` | Edges of what is typed in or checked. When empty, those have nothing but their edge |
| `pen`, `pen-wash` | Focus, the current tab, checked boxes, filters that are on |
| `bad`, `good`, `caution` and their `-wash` | Verdicts, always next to a word or a sign |
| `series-1` to `series-5`, `series-other` | Chart series, in this order |
| `heat-1` to `heat-5` | Retention, in steps of 20% |

- Greys have no hue. A color here always says something, so everything else says nothing. A test checks this.
- Tailwind's own colors, text sizes, radii and shadows are removed. `bg-blue-500` does nothing, and a test rejects names from other systems.
- Every token holds its light and dark value together, so components never write `dark:`.
- Buttons are ink, not pen.
- An item keeps its series color when filters change. The sixth item and the previous period are `series-other`.

## Type and shape

- Geist, and Geist Mono for names as they are in code: events, files, IDs. Korean uses the system face.
- Text is 14px. Page titles are `text-xl`, and `text-2xl` is only for the numbers in `Metrics`. Labels are `ink-soft`, and what can be pressed is medium.
- Radii are 4px for marks, 6px for controls, 10px for cards, sheets and popups.
- `shadow-sm` is for what can be pressed, `shadow-md` for what floats. Cards have only an edge.
- Controls in a row are all `h-control`, 32px. On touch screens that becomes 44px by itself.
- Every page in the menu has an icon, and so has a control that stands without a label. A title, a tab or a row has none.
- A change is a `Badge` beside its number, always with its sign.
- The area under a line is filled when the axis starts at 0 and there is one line, besides the period before. An area that starts at 90% would lie about the amount.
- Hover changes at once. Popups fade for 0.1s. Charts and skeletons do not move.
- No gradients, blur, glow, stripes down one side or uppercase labels. A test looks for them here and in `apps/web`.

## Page

- The `Sidebar` lies on the `Desk`: the logo, the project, the pages. Beside it is one sheet of `Paper`.
- At the top of the paper is the `FilterBar`. It stays in sight while the page scrolls. The page itself scrolls, not a box inside it, so the keyboard, find and the back button work as usual.
- Then a title with its actions, then `Card`s, 16px apart. A card is one subject: the numbers with their chart, or one list. No cards inside cards.
- Every page is in the menu, on a phone too, where it is a row that scrolls. There is no menu button and no strip of icons without names.
- A popup starts at the left edge of its control, is at least as wide, and its text stands right under the text of the control.

## Principles

1. **Numbers first.** A screen holds data and the controls that filter it. No greetings, tips, written summaries or decoration.
2. **A number of people opens those people**, in a `Dialog` with `placement="side"`: in lists, funnels and errors. Where they cannot be named by what they did, as in a retention cell or "Other", the number is plain text.
3. **Say when we don't know.** An unfinished period is "In progress", a missing value is `–`, and under 30 people is "Small sample".
4. **A mark is a claim.** Something is marked as bad only when it is clearly worse than the rest, by more than chance. The lowest of ten rows always exists and is usually noise. Rank by counts, never by rates.
5. **Comparison is not cause.** Next to errors and conversion, say "This does not show that one caused the other."

## Looking like ourselves

The frame is what people know from other products: a menu with icons, cards, soft edges. Being different there only looks unfinished. What is ours is what the screen shows. For each part, ask:

1. **Why is it here?** If the answer is that such screens usually have one, leave it out.
2. **Would it fit any other product?** What is ours is visits, behavior and errors in one place. Show them together. `LineChart` has `below` for this: whatever number is chosen, errors are under it on the same days, and a release runs through both. The chart shows when something broke, and `BarList` shows where.
3. **What about the other states?** Empty, loading, failed and long text are part of the design.

## Words

- English is the default and Korean is the second language. Text inside components is in `use-locale.ts`, in both.
- Short sentences in sentence case. No exclamation marks, emoji or apologies.
- A button says what happens: "Create project", "Copy for an agent". The dialog it opens repeats the verb.
- An error says what is wrong and how to fix it: "Not a valid address. Example: https://myapp.com".
- A rate comes with its count: "11% (2 of 18)".
- Korean uses short 합니다체: "이 조건에서는 에러가 없습니다".

## Files

| Path | What |
|---|---|
| `src/components/` | Components, with their stories next to them |
| `src/hooks/use-locale.ts` | Language, and how numbers are written |
| `src/lib/styles.ts` | Styles that several components share: fields, popups, items |
| `src/styles/globals.css` | The tokens |

Components draw what they are given. They never call the API.
