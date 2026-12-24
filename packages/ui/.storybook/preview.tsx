import addonA11y from "@storybook/addon-a11y"
import addonDocs from "@storybook/addon-docs"
import addonThemes, { withThemeByDataAttribute } from "@storybook/addon-themes"
import { definePreview } from "@storybook/react-vite"
import addonPseudoStates from "storybook-addon-pseudo-states"

import { type Locale, LocaleContext } from "../src/hooks/use-locale"
import "../src/styles/globals.css"

declare const __THEME__: string | undefined

export default definePreview({
  addons: [addonDocs(), addonA11y(), addonThemes(), addonPseudoStates()],
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    a11y: { test: "error" },
  },
  globalTypes: {
    locale: {
      description: "Language",
      toolbar: {
        icon: "globe",
        items: [
          { value: "en", title: "English" },
          { value: "ko", title: "한국어" },
        ],
      },
    },
  },
  initialGlobals: { locale: "en" },
  decorators: [
    withThemeByDataAttribute({
      attributeName: "data-theme",
      themes: { light: "light", dark: "dark" },
      defaultTheme: typeof __THEME__ === "string" ? __THEME__ : "light",
    }),
    (Story, { globals }) => (
      <LocaleContext value={globals.locale as Locale}>
        <Story />
      </LocaleContext>
    ),
  ],
})
