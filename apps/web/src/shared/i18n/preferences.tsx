import { createContext, type ReactNode, use, useEffect, useState } from "react"

import { type Locale, LocaleContext } from "@openanalytics/ui/hooks/use-locale"

export type Theme = "system" | "light" | "dark"
type Preferences = { locale: Locale; theme: Theme }

const key = "openanalytics.preferences"

function read(): Preferences {
  const defaults: Preferences = { locale: "en", theme: "system" }
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? "{}") }
  } catch {
    return defaults
  }
}

const PreferencesContext = createContext<
  (Preferences & { set: (change: Partial<Preferences>) => void }) | null
>(null)

export function usePreferences() {
  const preferences = use(PreferencesContext)
  if (!preferences) throw new Error("usePreferences needs a PreferencesProvider above it")
  return preferences
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(read)
  const { locale, theme } = preferences
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dataset.theme = theme
    localStorage.setItem(key, JSON.stringify({ locale, theme }))
  }, [locale, theme])
  return (
    <PreferencesContext
      value={{
        ...preferences,
        set: (change) => setPreferences((previous) => ({ ...previous, ...change })),
      }}
    >
      <LocaleContext value={locale}>{children}</LocaleContext>
    </PreferencesContext>
  )
}
