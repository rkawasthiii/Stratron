FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/gateway/package.json ./apps/gateway/
COPY apps/gateway/tsconfig.json ./apps/gateway/
COPY apps/gateway/tsconfig.build.json ./apps/gateway/
COPY apps/gateway/nest-cli.json ./apps/gateway/
COPY packages/ ./packages/

RUN pnpm install --frozen-lockfile

COPY apps/gateway/ ./apps/gateway/

RUN pnpm --filter gateway run build
RUN pnpm deploy --filter gateway --prod /prod/gateway

FROM node:22-alpine AS runner

WORKDIR /app
COPY --from=builder /prod/gateway ./

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3000
CMD ["node", "dist/main.js"]
