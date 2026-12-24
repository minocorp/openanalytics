import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useState } from "react"

import { useFilters } from "@/features/filters"
import { api, type MetricId, type Property, type Scope } from "@/shared/api"
import { usePropertyText, useText } from "@/shared/i18n"
import { Failed, Loading } from "@/shared/ui"
import { BarList } from "@openanalytics/ui/components/bar-list"
import { Card } from "@openanalytics/ui/components/card"
import { Empty } from "@openanalytics/ui/components/empty"
import { Tab, TabList, TabPanel, Tabs } from "@openanalytics/ui/components/tabs"

import { formats, rateFor } from "../model/report"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function Breakdown({
  scope,
  metric,
  tabs,
}: {
  scope: Scope
  metric: MetricId
  tabs: Property[]
}) {
  const t = useText({ en, ko })
  const [tab, setTab] = useState(tabs[0])
  return (
    <Card>
      <Tabs value={tab} onValueChange={setTab}>
        <TabList>
          {tabs.map((property) => (
            <Tab key={property} value={property}>
              {t.tabs[property]}
            </Tab>
          ))}
        </TabList>
        {tabs.map((property) => (
          <TabPanel key={property} value={property}>
            <Rows scope={scope} metric={metric} by={property} />
          </TabPanel>
        ))}
      </Tabs>
    </Card>
  )
}

function Rows({ scope, metric, by }: { scope: Scope; metric: MetricId; by: Property }) {
  const t = useText({ en, ko })
  const text = usePropertyText()
  const { add } = useFilters()
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    ...api.breakdown.queryOptions({ input: { ...scope, by } }),
    placeholderData: keepPreviousData,
  })
  if (!data && isError) return <Failed onRetry={refetch} />
  if (!data) return <Loading />
  const rate = rateFor(metric)
  const count = rate === metric ? "visitors" : metric
  const items = data.rows
    .map(({ value, metrics, smallSample, moreErrors }) => ({
      id: value,
      label: text.value(by, value),
      value: metrics[count] ?? 0,
      rate: metrics[rate],
      smallSample,
      worse: rate === "error_free_sessions" && moreErrors,
    }))
    .filter((item) => item.value)
    .sort((a, b) => b.value - a.value)
  if (!items.length) return <Empty title={t.nothing} />
  return (
    <BarList
      className={isPlaceholderData ? "opacity-50" : undefined}
      items={items}
      total={data.total[count] ?? 0}
      groups={data.groups}
      columns={[t.metrics[count], t.metrics[rate]]}
      rateFormat={formats[rate]}
      onSelect={(value) => add(by, value)}
    />
  )
}
