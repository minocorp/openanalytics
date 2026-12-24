import { Link } from "@tanstack/react-router"

import type { Person } from "@/shared/api"
import { useText } from "@/shared/i18n"

const texts = {
  en: (id: string) => `Visitor ${id}`,
  ko: (id: string) => `방문자 ${id}`,
}

export function usePersonName() {
  const visitor = useText(texts)
  return ({ id, signedIn }: Pick<Person, "id" | "signedIn">) =>
    signedIn ? id : visitor(id.slice(-6))
}

export function PersonLink({
  project,
  person,
}: {
  project: string
  person: Pick<Person, "id" | "signedIn">
}) {
  const name = usePersonName()
  return (
    <Link
      to="/p/$project/people/$person"
      params={{ project, person: person.id }}
      className="block truncate rounded-sm font-medium underline-offset-4 focus-pen hover:underline"
    >
      {name(person)}
    </Link>
  )
}
