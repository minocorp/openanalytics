FROM --platform=$BUILDPLATFORM oven/bun:1.4.5 AS web
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --ignore-scripts
RUN cd apps/web && bunx --bun vite build

FROM --platform=$BUILDPLATFORM oven/bun:1.4.5 AS server
ARG TARGETARCH
WORKDIR /app
COPY package.json bun.lock tsconfig.json ./
COPY apps/server apps/server
COPY apps/cli/package.json apps/cli/
COPY apps/web/package.json apps/web/
COPY packages/contract packages/contract
COPY packages/sdk packages/sdk
COPY packages/ui/package.json packages/ui/
RUN bun install --frozen-lockfile --ignore-scripts --production --filter @openanalytics/server \
  --os linux --cpu $([ "$TARGETARCH" = arm64 ] && echo arm64 || echo x64)
COPY --from=web /app/apps/web/dist apps/web/dist

FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY --from=server /app .
USER bun
EXPOSE 3000
CMD ["bun", "apps/server/src/main.ts"]
