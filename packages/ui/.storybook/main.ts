import { defineMain } from "@storybook/react-vite/node"
import tailwindcss from "@tailwindcss/vite"

export default defineMain({
  storySorts: [{ order: ["Guidelines", "Tokens", "Primitives", ["Overview"], "Data"] }],
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.mdx", "../src/**/*.stories.tsx"],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-themes",
    "@storybook/addon-vitest",
    "storybook-addon-pseudo-states",
  ],
  core: { disableTelemetry: true },
  viteFinal: (config) => ({
    ...config,
    plugins: [...(config.plugins ?? []), tailwindcss()],
  }),
})
