FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/notification-svc/package.json ./apps/notification-svc/
COPY apps/notification-svc/tsconfig.json ./apps/notification-svc/
COPY apps/notification-svc/tsconfig.build.json ./apps/notification-svc/
COPY apps/notification-svc/nest-cli.json ./apps/notification-svc/
COPY packages/ ./packages/

RUN pnpm install --frozen-lockfile

COPY apps/notification-svc/ ./apps/notification-svc/

RUN pnpm --filter notification-svc run build
RUN pnpm deploy --filter notification-svc --prod /prod/notification-svc

FROM node:22-alpine AS runner

WORKDIR /app
COPY --from=builder /prod/notification-svc ./

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3005
CMD ["node", "dist/apps/notification-svc/src/main.js"]
