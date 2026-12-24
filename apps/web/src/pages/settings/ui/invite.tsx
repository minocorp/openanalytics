import { useMutation, useQueryClient } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import { useState } from "react"

import { api, type Role, roles } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { CopyField } from "@openanalytics/ui/components/copy-button"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { RadioGroup } from "@openanalytics/ui/components/radio-group"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function Invite() {
  const t = useText({ en, ko })
  const queryClient = useQueryClient()
  const [role, setRole] = useState<Role>("viewer")
  const { data, mutate, isPending, reset } = useMutation(
    api.invite.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: api.members.key() }),
    }),
  )
  return (
    <Dialog
      onOpenChange={(open) => open && reset()}
      title={data ? t.linkTitle : t.inviteTitle}
      description={data ? t.linkBody : t.inviteBody}
      trigger={
        <Button size="sm">
          <PlusIcon />
          {t.invite}
        </Button>
      }
    >
      {data ? (
        <div className="pb-3">
          <CopyField text={data.link} />
        </div>
      ) : (
        <div className="grid gap-4 pb-3">
          <RadioGroup
            label={t.role}
            options={roles.map((value) => ({
              value,
              label: t.roles[value],
              description: t.rolesAbout[value],
            }))}
            value={role}
            onValueChange={setRole}
          />
          <Button
            variant="primary"
            loading={isPending}
            onClick={() => mutate({ role })}
            className="justify-self-end"
          >
            {t.createLink}
          </Button>
        </div>
      )}
    </Dialog>
  )
}
