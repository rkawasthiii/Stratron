FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/tenant-svc/package.json ./apps/tenant-svc/
COPY apps/tenant-svc/tsconfig.json ./apps/tenant-svc/
COPY apps/tenant-svc/tsconfig.build.json ./apps/tenant-svc/
COPY apps/tenant-svc/nest-cli.json ./apps/tenant-svc/
COPY apps/tenant-svc/prisma.config.ts ./apps/tenant-svc/
COPY packages/ ./packages/

RUN pnpm install --frozen-lockfile

COPY apps/tenant-svc/ ./apps/tenant-svc/

RUN cd apps/tenant-svc && pnpm exec prisma generate
RUN pnpm --filter tenant-svc run build
RUN pnpm deploy --filter tenant-svc --prod /prod/tenant-svc
RUN mkdir -p /prod/tenant-svc/node_modules/.prisma && cp -r /app/node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client /prod/tenant-svc/node_modules/.prisma/

FROM node:22-alpine AS runner

WORKDIR /app
COPY --from=builder /prod/tenant-svc ./
COPY --from=builder /app/apps/tenant-svc/prisma ./prisma
COPY --from=builder /app/apps/tenant-svc/prisma.config.ts ./prisma.config.ts

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3002
CMD ["node", "dist/src/main.js"]
