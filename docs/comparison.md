# 비교

2026-12-23에 공식 문서를 읽고 정리했다. OpenAnalytics 칸의 ✅는 지금 있는 것, 숫자는 [앞으로 만드는 단계](product.md#버전)다. ❌는 읽은 공식 문서의 기능 설명에 없거나 안 된다고 적힌 것이고, "확인 못 함"은 문서만으로 판단하기 어려웠다는 뜻이다. 직접 설치해 보지는 않았다.

## 기능

| | OpenAnalytics | PostHog | Sentry | Umami | Plausible 직접 설치판 | Bugsink | Vercel Analytics | Cloudflare Web Analytics |
|---|---|---|---|---|---|---|---|---|
| 방문자, 유입, 페이지 | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ |
| 직접 정한 이벤트 | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | 유료만 | ❌ |
| 클릭 자동 기록 | ✅ | ✅ | 확인 못 함 | 확인 못 함 | 확인 못 함 | ❌ | 확인 못 함 | 확인 못 함 |
| 퍼널 | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | 확인 못 함 | ❌ |
| 리텐션 | ✅ | ✅ | ❌ | ✅ | 확인 못 함 | ❌ | 확인 못 함 | ❌ |
| 에러 수집과 묶기 | ✅ | ✅ | ✅ | 클라우드에 있음 | ❌ | ✅ | ❌ | ❌ |
| 웹 소스맵 | ✅ | ✅ | ✅ | 확인 못 함 | ❌ | ✅ | ❌ | ❌ |
| iOS 크래시 | 4단계 | ✅ | ✅ | ❌ | ❌ | 확인 못 함 | ❌ | ❌ |
| 화면 녹화 | 5단계 | ✅ | ✅ | 클라우드 상위 요금제 | ❌ | ❌ | ❌ | ❌ |
| 플래그, A/B 테스트 | 6단계 | ✅ | 확인 못 함 | ❌ | ❌ | ❌ | ❌ | ❌ |
| 성능 추적 | 웹 속도만 | 확인 못 함 | ✅ | ❌ | ❌ | ❌ | 별도 제품 | 웹 속도만 |
| MCP | ✅ | ✅ | ✅ | ✅ | 확인 못 함 | 확인 못 함 (API 있음) | 확인 못 함 | 확인 못 함 |
| 에이전트가 SQL 실행 | ✅ | ✅ | 확인 못 함 | 확인 못 함 | 확인 못 함 | 확인 못 함 | 확인 못 함 | 확인 못 함 |

## 비용과 직접 설치

| | 무료로 쓰는 양 | 무료 프로젝트 | 보관 | 직접 설치 | 필요한 서버 |
|---|---|---|---|---|---|
| **OpenAnalytics** | 제한 없음 | 제한 없음 | 정하기 나름 | 기본 방식 | CPU 2개, 메모리 2GB 목표 |
| [PostHog](https://posthog.com/pricing) | 월 이벤트 100만, 에러 10만, 녹화 5,000 | 1개. 카드를 등록하면 6개 | 1년 | 되지만 [공식 지원 없음](https://posthog.com/docs/self-host). k8s 지원 종료, 유료 기능 빠짐 | CPU 4개, 메모리 16GB |
| [Sentry](https://sentry.io/pricing/) | 월 에러 5,000, 사용자 1명 | 제한 없음 | 30일 | [됨](https://develop.sentry.dev/self-hosted/) | CPU 4개, 메모리 16GB + 스왑 16GB |
| [Umami](https://umami.is/pricing) | 월 이벤트 10만 | 확인 못 함 | 6개월 | [됨](https://github.com/umami-software/umami), MIT | 앱 + Postgres |
| [Plausible](https://plausible.io/self-hosted-web-analytics) | 클라우드는 유료 | | | 됨, AGPL. 퍼널 등 빠짐 | 앱 + Postgres + ClickHouse |
| [Bugsink](https://www.bugsink.com/) | 월 1.5만 | 확인 못 함 | 확인 못 함 | 됨, 모든 기능 | 컨테이너 하나 |
| [Vercel](https://vercel.com/docs/analytics/limits-and-pricing) | 월 5만 | 확인 못 함 | 1개월 | 안 됨 | |
| [Cloudflare](https://developers.cloudflare.com/web-analytics/faq/) | 모든 요금제에 포함 | 프록시를 안 쓰면 10개 | 6개월, 7일 뒤 약 10%로 줄임 | 안 됨 | |

유료 가격: PostHog는 100만 건을 넘으면 이벤트당 $0.00005, 에러는 10만 건을 넘으면 건당 $0.00037. Sentry Team은 월 $29에 에러 5만 건.

## 읽는 법

- **기능은 PostHog가 가장 가깝고 더 많다.** 분석, 에러, iOS 크래시, MCP, SQL까지 이미 있다. "한곳에 모였다"나 "에이전트가 쓴다"만으로는 새로 만들 이유가 안 된다.
- **PostHog에 없는 것은 가볍고 제대로 지원되는 직접 설치다.** 16GB가 필요하고 공식 지원이 없으며 k8s도 끊겼다.
- **가벼운 도구는 한쪽만 한다.** Bugsink는 에러만 하고, Plausible 직접 설치판에는 퍼널이 없다. Umami가 가장 넓지만 에러와 녹화가 직접 설치판에도 있는지 확인하지 못했다.

그래서 OpenAnalytics의 자리는 **"PostHog의 핵심과 에러 수집을 작은 서버 하나에서 제한 없이"** 이다.

## 다른 도구에서 가져온 것

| 도구 | 가져온 것 |
|---|---|
| [Umami](https://docs.umami.is/docs/metric-definitions) | 숫자를 세는 방법을 문서로 공개한다 |
| [Rybbit](https://www.rybbit.com/docs/self-hosting-guides/self-hosting-manual) | 퍼널 단계에서 바로 그 사람들의 기록으로 간다 |
| [OpenPanel](https://openpanel.dev/docs/how-it-works) | 서버에서 온 이벤트는 세션을 만들지 않는다 |
| [Swetrix](https://swetrix.com/docs/visitor-identification) | 먼저 식별된 사용자가 우선한다 |
| [Sentry](https://docs.sentry.io/concepts/data-management/event-grouping/) | 버전을 기준으로 고침과 재발을 판단한다 |
| [GrowthBook](https://docs.growthbook.io/statistics/sequential) | A/B 테스트를 도중에 봐도 결론이 틀리지 않는 계산 |
| [Unleash](https://docs.getunleash.io/concepts/technical-debt) | 오래된 플래그를 표시한다 |
