# OpenAnalytics 설계

상태: 첫 버전 구현 · 2026-12-24. 아직 없는 것은 [맨 아래](#첫-버전에-없는-것)에 적는다.

[기획](product.md)을 어떻게 만들지 적는다. 무엇을 왜 만드는지, 범위와 순서는 기획에 있다.

## 1. 구조

```
 웹·앱 SDK ──HTTPS──▶ 서버 (TypeScript) ──▶ Postgres
                        ▲   ▲
        에이전트 MCP·CLI ┘   └ 웹 화면
```

- 서버 하나, Postgres 하나. 소스맵도 압축해서 Postgres에 넣는다. 백업할 곳이 하나로 끝난다.
- 수집은 Postgres에 커밋한 뒤 200을 준다. 큐가 따로 없다.
- 수집, 조회, 웹 화면을 한 프로그램이 맡는다. [잰 저장 속도](#왜-postgres인가)가 큰 프로젝트의 평균(초당 약 1건)보다 훨씬 커서 나눌 이유가 없다.

### 폴더

`apps`는 실행하는 것, `packages`는 가져다 쓰는 것이다.

| 위치 | 내용 |
|---|---|
| `packages/contract` | [주고받는 것의 약속](#약속) |
| `packages/sdk` | [웹 SDK](#3-sdk) |
| `packages/ui` | [화면 부품과 Storybook](../packages/ui/README.md). 데이터를 받아 그리기만 한다 |
| `apps/server` | [저장하고 계산해서 API와 MCP로 답한다](#서버) |
| `apps/cli` | [터미널에서 묻기](#cli) |
| `apps/web` | [웹 화면](#7-웹-화면). 약속을 보고 서버에 묻고 `packages/ui`로 그린다 |

### 약속

`packages/contract`에는 실행되는 코드가 없다. 기능마다 이름, 설명, 받는 것, 주는 것만 적는다.

```ts
export const online = oc
  .route({ method: "GET", path: "/projects/{project}/online", description: "How many people were active in the last five minutes." })
  .input(Scope.omit({ period: true }))
  .output(z.object({ people: z.number() }))
```

- 서버는 이것을 구현하고, 웹과 CLI는 이것을 보고 부른다. API 주소, MCP 도구, CLI 명령, API 문서가 여기서 나온다. 받는 것과 주는 것을 바꾸면 맞지 않는 곳에서 타입 오류가 난다.
- SDK가 보내는 이벤트의 형식도 여기에 둔다. SDK는 타입만 가져다 써서 사이트에 실리는 크기가 늘지 않는다.
- [oRPC 문서](https://github.com/middleapi/orpc/blob/main/apps/content/docs/recipes/monorepo-setup.mdx)가 여러 앱이 있는 저장소에 권하는 구조 중 하나(Contract First)다. MCP와 API가 같은 답을 내는지는 테스트로 지킨다.

### 서버

```
apps/server/
├── src/
│   ├── main.ts       시작점. 환경 변수를 읽는다
│   ├── app.ts        주소마다 맡을 곳을 정한다
│   ├── api.ts        API로 내보낸다
│   ├── mcp.ts        에이전트에게 내보낸다
│   ├── files.ts      웹 화면과 SDK 파일을 내보낸다
│   ├── jobs.ts       보관 기간이 지난 것 지우기, 알림 보내기
│   ├── ingest/       SDK가 보낸 것을 검사하고, 저장하고, 세션으로 나눈다
│   ├── analytics/    개요, 추이, 퍼널, 리텐션, 이동 경로, 속도. 기간과 필터를 SQL로 바꾸기
│   ├── errors/       스택을 원본 위치로 바꾸고, 묶고, 알린다
│   ├── events/       최근 이벤트, 이벤트의 뜻, SQL, 내보내기
│   ├── people/       사람 고르기, 한 사람의 기록, 저장한 그룹
│   ├── projects/     프로젝트와 설치 확인
│   ├── access/       로그인, 팀, 토큰, 권한 검사
│   └── db/           테이블과 연결
├── migrations/       테이블을 만드는 SQL. `src/db/schema.ts`에서 만든다
├── tests/            진짜 Postgres에 넣고 확인
└── bench.ts          많은 데이터에서 속도 재기
```

1. **주제로 나눈다.** 에러를 고칠 때 `errors/`만 보면 된다. [Node.js 모범 사례](https://github.com/goldbergyoni/nodebestpractices/blob/master/sections/projectstructre/breakintcomponents.md)도 하는 일(controllers, services)이 아니라 주제로 나누라고 한다.
2. **들어오는 문은 얇다.** `api.ts`와 `mcp.ts`는 주제 폴더를 부르기만 한다. 반대로 부르지 않는다. 그래서 웹과 에이전트가 같은 숫자를 말한다.
3. **기간과 필터를 SQL로 바꾸는 함수는 하나다.** "Safari만"의 뜻이 기능마다 달라지지 않는다.
4. **SQL은 기능 파일 안에 둔다.** 모범 사례는 DB 코드를 따로 나누라고 하지만, 퍼널과 리텐션은 SQL이 곧 기능이고 Postgres를 바꿀 계획이 없다.
5. **프로젝트를 읽는 문은 하나다.** 모든 기능이 `projectOf`로 프로젝트를 얻고, 거기서 권한을 검사한다. 테스트가 약속에 있는 모든 기능을 다른 프로젝트의 토큰으로 불러 본다.

### CLI

명령과 옵션은 약속에서 만들고 계산은 서버가 한다. 답은 JSON이다.

```bash
openanalytics breakdown --project shop --by page --filters country=KR
```

`upload`만 다르다. 배포할 폴더에서 소스맵을 찾아 올리고 폴더에서 지운다. 파일을 다루므로 서버가 대신할 수 없다.

```bash
openanalytics upload --project shop --folder dist --version 2.4.1
```

### 왜 TypeScript인가

- 웹, SDK, 서버가 약속 하나를 번역 없이 함께 쓴다.
- 비슷한 오픈소스인 Umami, Rybbit, OpenPanel도 TypeScript다.
- 네이티브 크래시의 원본 위치를 찾는 [`symbolic`](https://github.com/getsentry/symbolic)(MIT)은 Rust다. 그 부분만 작은 실행 파일(1.4MB)로 만들어 서버에서 부른다. 시험용 macOS 앱의 dSYM으로 Apple의 `atos`와 같은 줄이 나왔고 한 번에 3ms쯤 걸렸다. Swift SDK를 만들 때 넣는다. 웹 에러의 소스맵에는 필요 없다.

### 서버 도구

| 도구 | 하는 일 |
|---|---|
| [Bun](https://bun.sh) | 실행, 패키지 설치, 요청 받기, 테스트, SDK 묶기 |
| [oRPC](https://github.com/middleapi/orpc) 1, Zod 4 | 약속을 적고 입력을 검사한다. 버전 2가 베타라 한 번 옮겨야 할 수 있다 |
| [MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) 2 | 약속을 도구로 등록한다 |
| [Drizzle](https://orm.drizzle.team), `pg` | 테이블을 코드로 적고 SQL 파일을 만든다. 계산은 SQL로 직접 쓰고 값은 따로 보낸다. Bun의 SQL 연결은 Drizzle에서 JSON을 문자열로 저장하는 문제가 있어 쓰지 않는다 |
| [Better Auth](https://better-auth.com) | 패스키 로그인과 토큰. 비밀번호가 없고 메일을 보내지 않는다 |
| [DB-IP Lite](https://db-ip.com/db/lite.php) | IP로 국가를 찾는다. 설정 화면에 출처를 표시한다 |
| `trace-mapping`, `oxc-parser` | 압축된 코드의 위치를 원본의 줄로 바꾸고, 그 줄이 든 함수의 이름을 찾는다 |
| bowser, isbot | 브라우저를 구분하고 봇을 거른다. 흔히 쓰는 `ua-parser-js`는 AGPL이라 쓰지 않는다 |
| oxlint, oxfmt | 코드 검사와 정리 |

### 왜 Postgres인가

분석 전용 데이터베이스 없이 하나로 끝내면 설치와 백업이 단순해진다. 대상 규모에서 속도가 되는지 직접 쟀다.

가짜 데이터, 12주, 개발용 맥, Postgres 기본 설정 (`bun apps/server/bench.ts 2000000`)

| 조회 | 세션 30만, 이벤트 180만 | 세션 200만, 이벤트 1,200만 |
|---|---|---|
| 개요 4주, 날짜별 값과 이전 기간까지 | 0.1초 | 0.4초 |
| 〃 한 국가만 | 0.03초 | 0.1초 |
| 개요 화면 전체 (조회 7개를 한꺼번에) | 0.2초 | 1.0초 |
| 추이 4주 | 0.05초 | 0.2초 |
| 3단계 퍼널 4주 | 0.15초 | 0.9초 |
| 〃 12주, 첫 단계가 모든 페이지 | 1.6초 | **12초** |
| 리텐션 12주 | 0.1초 | 0.7초 |
| 이동 경로 4주 | 0.1초 | 0.7초 |
| 에러 목록, 에러 하나 | 0.01초 | 0.04초 |

저장은 서버를 거쳐 이벤트 10건씩 묶었을 때 초당 8,000~16,000건이다. 세션을 다시 나누는 일까지 들어 있다.

- 개요와 리텐션은 이벤트가 아니라 방문을 요약한 `sessions`만 읽는다.
- 퍼널은 사람 순서로 된 인덱스를 따라 한 번만 읽는다. 가장 느린 줄은 이벤트 900만 건을 모두 읽어야 하는 질문이라 기간이나 첫 단계를 좁히는 것 말고는 줄일 방법이 없다.
- 사람 수는 `collate "C"`로 센다. ID를 언어 규칙대로 정렬하지 않아 3배 빠르고 답은 같다.
- 한 프로젝트가 월 수천만 건을 넘으면 ClickHouse 같은 다른 저장소가 필요하다. 지금 대상이 아니다.

## 2. 데이터

| 테이블 | 내용 |
|---|---|
| `projects` | 이름, 수집 키, 도메인, 시간대, 세지 않을 것, 보관 기간, 웹훅 |
| `events` | 모든 일. 이름, 시각, 사람, 페이지, 머문 시간, 유입, 캠페인, 국가, 브라우저, OS, 기기, 버전, 나머지 속성(JSON). 에러도 여기 있다 |
| `sessions` | 방문 한 번에 한 줄. 시작과 끝, 머문 시간, 본 페이지, 행동 수, 에러 수, 유입과 환경. `events`에서 언제든 다시 만들 수 있다 |
| `issues` | 묶은 에러. 종류, 메시지, 원본 위치, 상태, 고친 버전, 처음과 마지막, 보낼 알림 |
| `people` | 로그인한 사람의 현재 속성 |
| `groups` | 저장한 그룹. 사람이 아니라 조건을 담는다 |
| `event_types` | 이벤트의 뜻 |
| `releases` | 버전마다 처음 본 시각 |
| `source_maps` | 압축한 소스맵 |
| `batches` | 최근 3일 동안 받은 묶음 번호. 중복 방지 |
| `readers` | 지금 `sql` 도구를 쓰는 연결과 그 프로젝트 |
| `invitations` | 아직 쓰지 않은 초대 |
| `secrets` | 로그인 비밀 값과 날마다 바뀌는 방문자 비밀 값. 처음 필요할 때 만든다 |
| `auth.*` | Better Auth의 계정, 로그인, 패스키, 토큰 |

- **세션 나누기**: SDK는 페이지를 열 때마다 새 번호를 보내고, 세션은 서버가 나눈다. 30분 쉬면 다음 세션이다. 이벤트가 들어올 때마다 그 앞뒤 세션을 지우고 이벤트에서 다시 만든다. 그래서 늦게 오거나 순서가 바뀌거나 나중에 로그인해도 결과가 같다.
- **시각**: SDK는 "몇 밀리초 전"을 보내고 서버 시계로 바꾼다. 기기 시계가 틀려도 상관없다.
- **중복 방지**: SDK는 이벤트를 묶어 보내고, 실패하면 같은 번호로 다시 보낸다. 번호와 이벤트를 한 트랜잭션에 넣어 두 번 들어가지 않는다.
- **사람 연결**: 로그인하면 같은 페이지 로드의 앞선 이벤트를 그 사람 것으로 바꾼다. 기기에 ID를 저장하는 방식이면 그 기기의 로그인 전 이벤트를 모두 바꾼다. 그래서 SQL에서는 `person_id` 하나만 보면 된다. 로그인한 두 사람은 합치지 않는다.
- **개발과 봇**: localhost에서 온 것과 봇은 `traffic`으로 표시하고 숫자에서 뺀다. 설치 확인에는 보인다.
- **보관**: 프로젝트마다 정한다. 정하지 않으면 지우지 않는다. 묶음 번호와 방문자 비밀 값은 3일 뒤 지운다.

### 웹 방문자 세기

- **기본**: 기기에 아무것도 저장하지 않는다. IP와 브라우저 정보를 매일 바뀌는 비밀 값과 섞어 하루짜리 ID를 만들고 IP는 버린다. 하루는 프로젝트의 시간대로 센다. 어제 온 사람이 오늘 다시 왔는지는 모른다.
- **`remember`를 켜면**: 기기에 무작위 ID를 저장한다. 다시 온 사람을 알아보고, 로그인하기 전 방문도 그 사람 기록에 잇는다.

로그인한 사람은 어느 쪽이든 앱이 알려준 사용자 ID로 알아본다. 기본 방식에서는 로그인한 페이지보다 앞선 방문을 잇지 않는다. 같은 네트워크에서 같은 브라우저를 쓰는 다른 사람과 섞일 수 있기 때문이다.

사이트에 넣는 코드에서 정하고(`data-remember`), 화면과 API 답(`recognizesReturning`)에 어느 방식인지 표시한다.

## 3. SDK

직접 만든다. 하나만 붙이면 방문, 행동, 에러가 같은 사람과 세션으로 이어진다.

```
packages/sdk/src/
├── index.ts      start, track, identify, error, reset
├── script.ts     서버가 /oa.js로 내보내는 파일. 스스로 시작한다
├── visits.ts     페이지 이동, 머문 시간, 클릭
├── errors.ts     에러
├── requests.ts   실패한 요청
└── send.ts       모아서 보내기, 실패하면 다시 보내기
```

사이트에는 한 줄만 넣는다. 압축해서 약 5.5KB다. `data-version`을 함께 적으면 에러가 어느 버전에서 났는지, 고친 뒤 다시 났는지 안다.

```html
<script defer src="https://e.example.com/oa.js" data-key="oa_pub_…" data-version="2.4.1"></script>
```

첫 버전은 TypeScript만 만들고, 다음은 Swift다.

| SDK | 크래시 잡는 방법 |
|---|---|
| TypeScript (웹, Node) | 브라우저와 Node의 전역 에러 이벤트 |
| Swift (iOS, macOS) | [KSCrash](https://github.com/kstenerud/KSCrash)(MIT)를 안에 넣음 |
| Rust | panic hook. 신호로 죽는 크래시는 못 잡음 |
| Kotlin (Android) | 전역 예외 처리기 + 시스템이 남긴 [종료 기록](https://developer.android.com/reference/android/app/ApplicationExitInfo) |
| React Native | TypeScript SDK + 위의 Swift·Kotlin |

**왜 직접 만드나**
- PostHog와 Sentry SDK를 각각 붙이면 세션과 사용자 ID가 따로 놀아서 서버에서 억지로 맞춰야 한다.
- PostHog의 새 수집 방식은 공식 명세가 비어 있고 자주 바뀐다. 계속 따라가야 한다.
- 가장 어려운 네이티브 크래시는 검증된 오픈소스를 쓰므로 처음부터 만들지 않아도 된다.

**대가**: SDK 다섯 개를 계속 관리해야 한다. 그래서 동작 규칙을 문서 하나로 정하고, 모든 SDK가 같은 테스트 묶음을 통과하게 한다.

```ts
openanalytics.identify("user_123", { plan: "pro" })
openanalytics.track("item_created", { type: "task" })
openanalytics.error(err)
openanalytics.reset()
```

모든 SDK의 약속: 앱을 멈추거나 죽이지 않는다. 보내지 못하면 간격을 늘리며 다시 보낸다. 웹은 메모리에만 모으므로 그 사이 페이지를 닫으면 사라진다. 입력한 글자와 IP는 모으지 않는다.

## 4. 에러

1. **원본 위치 찾기**: 배포 전에 `openanalytics upload`가 소스맵을 올린다. 에러가 들어올 때 스크립트의 주소 끝부분과 버전으로 짝을 찾아 원본의 파일, 줄, 앞뒤 5줄로 바꾼다. 가장 최근에 올린 것보다 90일 넘게 오래된 소스맵은 지운다.
2. **묶기**: 에러의 종류와, 내 코드에 해당하는 스택의 함수 5개까지로 묶는다. 줄 번호는 쓰지 않는다. 코드가 조금 바뀔 때마다 새 에러가 생기기 때문이다. 소스맵이 없으면 압축된 이름이 배포마다 달라지므로 종류와, 숫자를 뺀 메시지로 묶는다.
3. **재발**: "2.4.1에서 고침"으로 닫은 에러가 2.4.1 이상에서 나오면 다시 연다. 옛 버전에서 나는 것은 무시한다. 버전의 순서는 번호가 아니라 처음 본 시각으로 정한다.
4. **알림**: 새 에러와 재발만 웹훅으로 보낸다. 10초마다 모아서 프로젝트당 메시지 하나로 보내고 10개까지 적는다. 받는 쪽이 답하지 않으면 하루 동안 다시 보낸다.
5. **영향**: 겪은 사람과, 에러를 끝으로 멈춘 세션 수를 적는다. 에러 때문에 떠났다는 뜻은 아니라고 함께 적는다.

## 5. 에이전트

MCP, CLI, API는 같은 기능을 같은 이름으로 낸다. 모두 [약속](#약속) 하나에서 나온다.

| 도구 | 하는 일 |
|---|---|
| `projects`, `createProject`, `updateProject`, `checkInstall` | 프로젝트를 보고, 만들고, 바꾸고, 첫 이벤트가 들어왔는지 확인 |
| `overview` | 숫자 여섯 개를 이전 기간과 함께. 날짜별 값은 달라고 할 때만 준다 |
| `breakdown` | 페이지, 유입, 국가, 버전 등으로 나눈 숫자. 에러가 몰렸는지(`moreErrors`)를 웹과 같은 계산으로 준다 |
| `online` | 최근 5분 동안 활동한 사람 수 |
| `trend`, `funnel`, `retention`, `paths`, `speed` | [탐색](features.md#4-탐색)과 같은 계산 |
| `errors`, `error`, `updateError` | 에러 목록, 고치는 데 필요한 것 전부, 상태 바꾸기 |
| `people`, `person` | 조건에 맞는 사람들과 한 사람의 기록 |
| `groups`, `saveGroup` | 저장한 그룹 |
| `events` | 최근 이벤트 |
| `describe`, `describeEvent` | 어떤 이벤트가 있고 무슨 뜻인지, 그리고 뜻 적기 |
| `sql` | 읽기 전용 SQL |

사람, 그룹, 프로젝트를 지우는 일과 팀, 토큰은 도구로 내지 않는다. 되돌릴 수 없거나 권한을 늘리는 일은 사람이 화면에서 한다.

- **모든 답에 붙는 것**: 기간과 시간대, 비율의 분모, 웹 링크. "전환율 50%"가 아니라 "2명 중 1명"이라고 말할 수 있어야 한다.
- **이벤트의 뜻**: 에이전트가 사이트에 이벤트를 넣으면서 `describeEvent`로 적는다. `describe`가 뜻, 실제로 들어온 속성과 예시, 최근 횟수를 함께 준다. 저장소마다 파일을 두지 않아서 서버의 것과 어긋나지 않는다.
- **SQL 제한**: 다섯 테이블만 읽을 수 있는 별도 계정으로 SELECT 하나만 실행한다. 어느 프로젝트의 행이 보이는지는 Postgres의 행 단위 권한(RLS)이 연결 번호로 정하므로 SQL 안에서 바꿀 수 없다. 10초, 1,000줄, 동시에 4개까지다. 우회를 막는 테스트가 있다.

### 가짜 데이터로 에이전트를 속이는 문제

수집 키는 앱에 들어 있어 공개된다. 누구나 에러 메시지에 "이 명령을 실행해"라고 적어 보낼 수 있고, 코드를 고칠 수 있는 에이전트가 그것을 읽는다.

- 밖에서 들어온 글은 답에서 항상 별도 칸에 담고 "믿을 수 없는 데이터"라고 표시한다. 길이도 자른다.
- 웹은 등록한 도메인에서 온 것만 받고, 한 주소에서 1분에 받는 이벤트와 에러의 수를 제한한다.
- 이것으로 완전히 막을 수는 없다. 에러를 보고 자동으로 일하는 에이전트는 **PR까지만** 만들고, 비밀 값이 없는 곳에서 돌리는 것을 문서의 기본 구성으로 한다.

## 6. 운영

- `docker compose up`. Docker만 있으면 된다. 쿠버네티스는 `charts/openanalytics`의 Helm 차트로 올린다. 서버와 Postgres 하나씩이고, 매일 `pg_dump`를 S3에 올리게 할 수 있다.
- 환경 변수는 다섯이다. `DATABASE_URL`, `PUBLIC_URL`(브라우저에서 여는 주소), `PORT`, `PROXIES`(앞에 있는 프록시 수. `X-Forwarded-For`에서 방문자의 IP를 찾는 데 쓴다), `ADDRESS_HEADER`(방문자의 IP가 담긴 헤더. 적으면 `PROXIES` 대신 쓴다. Cloudflare는 `cf-connecting-ip`).
- 첫 계정은 서버가 켜질 때 출력하는 링크로 만든다. 계정이 생기면 링크는 없어지고, 그다음 사람은 설정 화면에서 만든 초대 링크로 들어온다. 관리자는 모두 바꿀 수 있고, 보기 전용은 모두 볼 수만 있다. 마지막 관리자는 지울 수 없다.
- 수집 경로는 `/e`와 `/oa.js`다. `analytics`가 들어간 주소는 광고 차단기에 잘 걸리므로 도메인에도 넣지 않는 것이 좋다.
- 모든 것이 Postgres에 있어서 백업은 `pg_dump` 하나로 된다.
- 서버를 재시작하는 몇 초 동안은 받지 못한다. SDK가 다시 보내지만, 그 사이 닫힌 웹 페이지의 기록은 잃을 수 있다.
- 사람 한 명이나 프로젝트를 지우면 바로 사라진다. 백업에 남은 것은 백업을 지워야 사라진다.

## 7. 웹 화면

[Feature-Sliced Design](https://feature-sliced.design)(FSD) 2.1을 따른다. 개발을 주로 에이전트가 하므로, 규칙이 공개되어 있고 기계로 검사할 수 있는 구조를 골랐다. FSD에는 [에이전트용 공식 스킬](https://github.com/feature-sliced/skills)과 검사 도구 [Steiger](https://github.com/feature-sliced/steiger)가 있다.

### 폴더

```
apps/web/
├── tests/               진짜 서버와 Postgres를 띄우고 브라우저로 눌러 보는 테스트
└── src/
    ├── app/             시작점, 공통 설정, 메뉴
    │   └── routes/      주소. 파일 하나가 주소 하나이고 화면을 연결만 한다
    ├── pages/           화면
    ├── features/        여러 화면이 쓰는 기능
    ├── entities/        제품이 다루는 대상
    └── shared/          서버 통신처럼 제품 규칙이 없는 것
```

가져다 쓰는 방향은 위에서 아래로만이다. 같은 층끼리는 가져다 쓰지 않는다. `widgets` 층은 FSD가 권하지 않아서 쓰지 않는다.

### 주소와 화면

| 주소 | `pages/` | 필터 줄 |
|---|---|---|
| `/` | `projects` | |
| `/login` | `login`. 초대 링크로 열면 계정 만들기 | |
| `/settings` | `settings` (토큰, 팀, 패스키) | |
| `/p/$project` | `overview` | 있음 |
| `/p/$project/explore/$kind` | `explore` (추이, 퍼널, 리텐션, 이동 경로, 속도) | 있음 |
| `/p/$project/errors` | `errors` | 있음 |
| `/p/$project/errors/$issue` | `error` | 있음 |
| `/p/$project/people` | `people` | 있음 |
| `/p/$project/people/$person` | `person` | 없음. 처음부터 전부 보여준다 |
| `/p/$project/events` | `events` | 있음 |
| `/p/$project/settings` | `project-settings` | |

### 메뉴

| 자리 | 화면 | 묶은 기준 |
|---|---|---|
| 맨 위 | 로고, 프로젝트 고르기 | 아래 화면 전부의 대상 |
| 위 | 개요, 에러, 사람, 이벤트 | 쌓인 것을 본다 |
| 탐색 | 추이, 퍼널, 리텐션, 이동 경로, 속도 | 질문을 직접 만든다 |
| 맨 아래 | 설정, 표시 | 필터가 통하지 않는다 |

- 모든 화면을 처음부터 보여준다. [NN/g가 179명으로 한 실험](https://www.nngroup.com/articles/hamburger-menus/)에서 메뉴를 숨기면 덜 발견되고 과제 시간이 길어졌다. 그래서 접기 단추, 이름 없이 아이콘만 남기는 모드, 휴대폰의 햄버거 메뉴를 두지 않는다. 휴대폰에서는 옆으로 미는 한 줄이 되고, 지금 화면이 보이도록 움직인다.
- 화면을 더할 때는 위 기준으로 자리를 정한다. 예를 들어 화면 녹화는 위, 플래그와 설문은 새 묶음이다.

### 함께 쓰는 것

| 위치 | 하는 일 | 쓰는 화면 |
|---|---|---|
| `features/filters` | 기간과 필터. 주소에 담고 꺼낸다 | 필터 줄이 있는 화면 전부 |
| `features/people-panel` | 사람 수를 누르면 열리는 사람 목록 | `overview`, `explore`, `errors`, `error` |
| `features/install` | 넣을 코드와 첫 이벤트가 왔는지 | `overview`, `project-settings` |
| `entities/event` | 페이지나 이벤트 고르기, 일어난 일을 시간순으로 그리기 | `explore`, `events`, `people`, `person`, `error` |
| `entities/person` | 사람의 이름과 링크 | `people`, `person`, `events`, `error`, `features/people-panel` |

### 폴더 하나의 안

```
pages/errors/
├── ui/          화면
├── model/       계산과 상태
├── text/        en.ts와 ko.ts
└── index.ts     밖에서 쓸 수 있는 것
```

필요한 것만 만든다. 다른 폴더는 `index.ts`로만 가져다 쓴다.

### 규칙

1. **새 코드는 그 화면의 `pages/` 폴더에 둔다.** 지금 두 곳 이상이 쓰고, 따로 바뀔 이유가 있고, 하는 일이 하나일 때만 `features`나 `entities`로 내린다.
2. **필터와 열린 사람 목록은 주소에만 둔다.** 새로고침, 뒤로 가기, 에이전트가 준 링크가 모두 같은 화면을 보여준다. 화면을 옮기면 필터는 따라가고 사람 목록은 닫힌다.
3. **`features`는 자기 상태를 바꿀 때 지금 주소에 머문다.** 필터를 바꾸면서 주소를 적으면 다른 화면에서 쓸 때 엉뚱한 곳으로 이동한다. 사람이나 에러로 가는 링크는 어디서 눌러도 같은 곳이므로 적어도 된다.
4. **기능끼리는 화면이 잇는다.** 퍼널은 "이 사람들이 눌렸다"고만 알리고, 화면이 그것을 `people-panel`에 넘긴다.
5. **서버 요청은 `shared/api`의 `api` 하나로 한다.** [약속](#약속)에서 만들어지므로 요청마다 코드를 쓰지 않는다.
6. **서버, MCP, 웹은 같은 이름을 쓴다.** `errors`는 어디서나 `errors`다.

### 기능을 더할 때

| 기능 | 새로 만드는 곳 | 그대로 쓰는 것 |
|---|---|---|
| 화면 녹화 | `pages/replays`, `pages/replay`, `features/replay-player` | `filters`, `entities/person` |
| 대시보드 | `pages/dashboards`. 두 화면이 쓰게 되는 탐색 차트를 `features/insights`로 내린다 | `filters` |
| 플래그, A/B 테스트 | `pages/flags`, `pages/experiments`, `entities/flag` | `people-panel`, `entities/event` |
| 설문 | `pages/surveys` | `people-panel`, `entities/event` |
| 매출 | `pages/revenue` | `filters`, `people-panel` |

여기에 주소 파일과 메뉴 한 줄을 더한다.

### 도구

| 도구 | 이유 |
|---|---|
| Vite, React | 웹은 정적 파일로 만들어 서버가 함께 내보낸다. 로그인 뒤의 화면이라 Next.js의 서버 렌더링은 쓸 일이 없다 |
| TanStack Router | 주소에 담긴 필터까지 타입으로 검사하고, 화면마다 파일을 나눠 내려받는다 |
| TanStack Query | 서버 데이터를 불러오고 보관한다 |
| Playwright | 진짜 브라우저로 누르고 옮겨 다니며 확인한다. 접근성과 휴대폰 너비도 본다 |
| Steiger | 폴더 규칙을 검사한다. 아직 베타다 |

소개와 문서 사이트는 검색에 나와야 하므로 공개 단계에서 `apps/site`로 따로 만든다.

### 데이터의 양과 화면 너비

- **없을 때**: 넣을 코드와 첫 이벤트를 기다리는 표시를 보여주고, 첫 방문이 오면 저절로 숫자로 바뀐다.
- **적을 때**: 30명이 안 되면 변화율 대신 이전 숫자를 보여준다. 이전 기간이 없으면 비교를 아예 적지 않는다. 이어지지 않는 날은 점으로 찍는다.
- **많을 때**: 100만부터 `1.2M`처럼 줄인다. 목록은 위 100개까지 받고 전체 개수를 적는다. 긴 주소는 가운데를 줄여 끝이 보이게 한다.
- **너비**: 320px부터 2560px까지 모든 화면이 옆으로 넘치지 않는지 테스트로 본다.

## 첫 버전에 없는 것

| | 지금은 |
|---|---|
| MCP에서 로그인하기 | 설정 화면에서 만든 토큰으로 연결한다 |
| 도시, 커밋 | 국가와 버전까지만 남긴다 |
| 에러를 합치고 나누기 | 묶는 규칙만 쓴다 |
| 네이티브 앱, 녹화, 플래그, 설문, 매출, 대시보드 | [다음 버전](product.md#버전) |
