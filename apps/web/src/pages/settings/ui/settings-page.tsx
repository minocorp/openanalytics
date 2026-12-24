import { useMutation } from "@tanstack/react-query"

import { auth, orThrow, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { Passkeys } from "./passkeys"
import { Team } from "./team"
import { Tokens } from "./tokens"

export function SettingsPage() {
  const t = useText({ en, ko })
  const { isAdmin } = useMe()
  const signOut = useMutation({
    mutationFn: () => orThrow(auth.signOut()),
    onSuccess: () => location.assign("/login"),
  })
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <header className="flex min-h-control items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">{t.title}</h1>
        <Button loading={signOut.isPending} onClick={() => signOut.mutate()}>
          {t.signOut}
        </Button>
      </header>
      <Tokens />
      {isAdmin && <Team />}
      <Passkeys />
      <p className="text-xs text-ink-soft">
        {t.attribution}{" "}
        <a href="https://db-ip.com" className="underline focus-pen">
          DB-IP
        </a>
      </p>
    </div>
  )
}
