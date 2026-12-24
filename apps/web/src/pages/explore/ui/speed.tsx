import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { useFilters } from "@/features/filters"
import { api, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Badge } from "@openanalytics/ui/components/badge"
import { Card } from "@openanalytics/ui/components/card"
import { Cell, Heading, Row, Table } from "@openanalytics/ui/components/table"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { Answer, Notes } from "./answer"

const FEW = 30
const limits = { lcp: [2.5, 4], inp: [0.2, 0.5], cls: [0.1, 0.25] } as const
type Vital = keyof typeof limits
const vitals = Object.keys(limits) as Vital[]
type Measured = Record<Vital, number | null> & { views: number }

export function Speed({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { period, filters, add } = useFilters()
  const query = useQuery({
    ...api.speed.queryOptions({ input: { project: project.id, period, filters } }),
    placeholderData: keepPreviousData,
  })
  return (
    <Answer query={query} isEmpty={({ total }) => !total.views}>
      {({ total, pages }) => (
        <>
          <Card>
            <Table>
              <thead>
                <Row>
                  <Heading>{t.page}</Heading>
                  <Heading number className="max-lg:hidden">
                    {t.views}
                  </Heading>
                  {vitals.map((vital) => (
                    <Heading key={vital} number>
                      {t[vital]}
                    </Heading>
                  ))}
                </Row>
              </thead>
              <tbody>
                <Row>
                  <Heading scope="row" className="font-semibold text-ink">
                    {t.allPages}
                  </Heading>
                  <Numbers {...total} />
                </Row>
                {pages.map(({ page, ...measured }) => (
                  <Row key={page}>
                    <Cell className="w-full max-w-0 min-w-32">
                      <button
                        type="button"
                        title={page}
                        onClick={() => add("page", page)}
                        className="max-w-full truncate rounded-sm underline-offset-4 focus-pen hover:underline"
                      >
                        {page}
                      </button>
                    </Cell>
                    <Numbers {...measured} />
                  </Row>
                ))}
              </tbody>
            </Table>
          </Card>
          <Notes>
            {t.speedNote} {pages.length === 100 && t.top(format(pages.length))}
          </Notes>
        </>
      )}
    </Answer>
  )
}

function Numbers({ views, ...measured }: Measured) {
  const t = useText({ en, ko })
  const { t: words, locale, format } = useLocale()
  const write = (value: number, vital: Vital) => {
    const digits = value.toLocaleString(locale, { maximumFractionDigits: 2 })
    return vital === "cls" ? digits : t.seconds(digits)
  }
  return (
    <>
      <Cell number className="max-lg:hidden">
        {format(views)}
      </Cell>
      {vitals.map((vital) => {
        const value = measured[vital]
        const [good, bad] = limits[vital]
        return (
          <Cell key={vital} number>
            {views < FEW ? (
              <span className="text-xs text-ink-soft">{words.smallSample}</span>
            ) : value === null ? (
              "–"
            ) : (
              <span className="inline-flex items-center gap-2">
                {value > bad ? (
                  <Badge tone="bad">{t.poor}</Badge>
                ) : (
                  value > good && <Badge tone="caution">{t.slow}</Badge>
                )}
                {write(value, vital)}
              </span>
            )}
          </Cell>
        )
      })}
    </>
  )
}
