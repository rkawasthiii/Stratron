FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/auth-svc/package.json ./apps/auth-svc/
COPY apps/auth-svc/tsconfig.json ./apps/auth-svc/
COPY apps/auth-svc/tsconfig.build.json ./apps/auth-svc/
COPY apps/auth-svc/nest-cli.json ./apps/auth-svc/
COPY apps/auth-svc/prisma.config.ts ./apps/auth-svc/
COPY packages/ ./packages/

RUN pnpm install --frozen-lockfile

COPY apps/auth-svc/ ./apps/auth-svc/

RUN cd apps/auth-svc && pnpm exec prisma generate
RUN pnpm --filter auth-svc run build
RUN pnpm deploy --filter auth-svc --prod /prod/auth-svc
RUN mkdir -p /prod/auth-svc/node_modules/.prisma && cp -r /app/node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client /prod/auth-svc/node_modules/.prisma/

FROM node:22-alpine AS runner

WORKDIR /app
COPY --from=builder /prod/auth-svc ./
COPY --from=builder /app/apps/auth-svc/prisma ./prisma
COPY --from=builder /app/apps/auth-svc/prisma.config.ts ./prisma.config.ts

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3001
CMD ["node", "dist/apps/auth-svc/src/main.js"]
