# OpenAnalytics

웹과 앱의 방문, 행동, 에러를 내 서버 한곳에 모으고, 에이전트가 읽고 답하고 고치게 하는 오픈소스.

지금은 웹사이트를 지원한다. 방문, 퍼널, 리텐션, 에러와 원본 위치, 사람별 기록을 웹, API, MCP, CLI로 본다. [기능](docs/features.md)과 [아직 없는 것](docs/design.md#첫-버전에-없는-것)

## 설치

Docker가 필요하다.

```bash
curl -fsSLO https://raw.githubusercontent.com/minocorp/openanalytics/main/compose.yaml
docker compose up --detach
docker compose logs server
```

로그에 나온 링크를 열어 첫 계정을 만들고, 프로젝트를 만들면 사이트에 넣을 코드 한 줄이 나온다. 에이전트는 설정 화면에서 만든 토큰으로 `/mcp`에 연결한다.

localhost가 아닌 곳에 둘 때는 https가 필요하다. 패스키가 https에서만 되기 때문이다. `.env`에 주소와 앞에 있는 프록시 수를 적는다.

```
PUBLIC_URL=https://e.example.com
PROXIES=1
```

Cloudflare처럼 방문자의 IP를 따로 알려주는 곳 뒤라면 `PROXIES` 대신 그 헤더를 적는다. 이 값이 틀리면 방문자 수와 국가가 틀린다.

```
ADDRESS_HEADER=cf-connecting-ip
```

새 버전은 `docker compose pull && docker compose up --detach`로 올린다.

에러를 원본 코드의 줄로 보려면 배포하기 전에 소스맵을 올린다. 올린 소스맵은 폴더에서 지워져 사이트에 공개되지 않는다. CLI는 `linux-x64`, `linux-arm64`, `darwin-arm64`용이 있다.

```bash
curl -fsSLo openanalytics https://github.com/minocorp/openanalytics/releases/latest/download/openanalytics-linux-x64
chmod +x openanalytics
export OPENANALYTICS_URL=https://e.example.com OPENANALYTICS_TOKEN=oa_…
./openanalytics upload --project shop --folder dist --version 2.4.1
```

모든 것이 Postgres에 있어서 백업은 이것으로 끝난다.

```bash
docker compose exec db pg_dump -U postgres --format custom openanalytics > openanalytics.dump
```

패스키를 모두 잃어버렸으면 계정을 지우고 서버를 다시 켠다. 새 링크가 나온다. 모은 데이터는 그대로 있고 토큰은 지워진다.

```bash
docker compose exec db psql -U postgres openanalytics -c 'delete from auth."user"'
```

### 쿠버네티스

Helm 차트가 서버와 Postgres를 올린다. 비밀번호가 담긴 Secret을 먼저 만든다. 나머지 설정은 [values.yaml](charts/openanalytics/values.yaml)에 있다.

```bash
git clone https://github.com/minocorp/openanalytics && cd openanalytics
kubectl create namespace openanalytics
kubectl -n openanalytics create secret generic openanalytics --from-literal=POSTGRES_PASSWORD=$(openssl rand -hex 24)
helm install openanalytics charts/openanalytics -n openanalytics --set url=https://e.example.com
kubectl -n openanalytics logs deploy/openanalytics
```

이미 쓰는 Postgres가 있으면 `postgres.enabled=false`로 두고 Secret에 `DATABASE_URL`을 넣는다. 백업은 그 Postgres에서 한다.

## 개발

[Bun](https://bun.sh)과 Docker가 필요하다.

```bash
bun install
bun run dev      # http://localhost:5175
bun run check    # 형식, 린트, 타입
bun run test     # 서버, CLI, 화면 부품, 브라우저
```

`charts/openanalytics/Chart.yaml`의 버전을 올리고 같은 이름의 태그(`v0.1.0`)를 푸시하면 이미지와 CLI가 나온다.

| 문서 | 내용 |
|---|---|
| [기획](docs/product.md) | 무엇을 왜, 어떤 순서로 만드나 |
| [기능 명세](docs/features.md) | 기능별 동작과 숫자를 세는 방법 |
| [설계](docs/design.md) | 구조, 데이터, SDK, 보안 |
| [비교](docs/comparison.md) | PostHog, Sentry 등과 비교 |
| [디자인 시스템](packages/ui/README.md) | 색, 글자, 화면 부품과 쓰는 규칙 (영어). `bun run storybook`으로 본다 |

## 라이선스

[Apache-2.0](LICENSE)
