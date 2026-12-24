import preview from "#.storybook/preview"

import { Badge } from "./badge"
import { Button } from "./button"
import { Card } from "./card"
import { Empty } from "./empty"
import { Notice } from "./notice"
import { Skeleton } from "./skeleton"

const meta = preview.meta({ title: "Primitives/Feedback", component: Badge })

export const Badges = meta.story({
  render: () => (
    <div className="flex gap-2">
      <Badge tone="bad">Open</Badge>
      <Badge tone="good">Fixed in 2.4.1</Badge>
      <Badge tone="caution">Small sample</Badge>
      <Badge>Ignored</Badge>
    </div>
  ),
})

export const Notices = meta.story({
  render: () => (
    <div className="grid max-w-2xl gap-3">
      <Notice title="Example data" action={<Button>Remove it</Button>}>
        These people and events are made up.
      </Notice>
      <Notice tone="caution" title="Events are arriving 12 minutes late">
        Today's numbers will still go up.
      </Notice>
      <Notice tone="bad" title="No events since 14:02" action={<Button>Check the setup</Button>} />
    </div>
  ),
})

export const EmptyLoadingFailed = meta.story({
  render: () => (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <Empty title="No events yet" action={<Button>Copy install code</Button>}>
          They show up here as soon as the code is in your app.
        </Empty>
      </Card>
      <Card padded>
        <div role="status" aria-label="Loading" className="grid gap-3 py-6">
          <Skeleton className="w-2/5" />
          <Skeleton />
          <Skeleton className="w-3/4" />
        </div>
      </Card>
      <Card>
        <Empty title="Stopped after 10 seconds" action={<Button>Show the last 7 days</Button>}>
          A shorter period will work.
        </Empty>
      </Card>
    </div>
  ),
})
