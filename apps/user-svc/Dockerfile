FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/user-svc/package.json ./apps/user-svc/
COPY apps/user-svc/tsconfig.json ./apps/user-svc/
COPY apps/user-svc/tsconfig.build.json ./apps/user-svc/
COPY apps/user-svc/nest-cli.json ./apps/user-svc/
COPY apps/user-svc/prisma.config.ts ./apps/user-svc/
COPY packages/ ./packages/

RUN pnpm install --frozen-lockfile

COPY apps/user-svc/ ./apps/user-svc/

RUN cd apps/user-svc && pnpm exec prisma generate
RUN pnpm --filter user-svc run build
RUN pnpm deploy --filter user-svc --prod /prod/user-svc
RUN mkdir -p /prod/user-svc/node_modules/.prisma && cp -r /app/node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client /prod/user-svc/node_modules/.prisma/

FROM node:22-alpine AS runner

WORKDIR /app
COPY --from=builder /prod/user-svc ./
COPY --from=builder /app/apps/user-svc/prisma ./prisma
COPY --from=builder /app/apps/user-svc/prisma.config.ts ./prisma.config.ts

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3003
CMD ["node", "dist/apps/user-svc/src/main.js"]
