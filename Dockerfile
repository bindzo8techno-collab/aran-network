# syntax=docker/dockerfile:1

# ============================================================
# 1. Dependencies
# ============================================================

FROM node:20-alpine AS deps

RUN apk add --no-cache libc6-compat openssl python3 make g++

WORKDIR /app

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && \
    corepack prepare pnpm@12.5.1 --activate

ENV npm_config_nodedir=/usr/local

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* ./

RUN pnpm config set ignore-scripts false && \
    pnpm install --frozen-lockfile


# ============================================================
# Prisma migration runner
# ============================================================

FROM node:20-alpine AS migrator

RUN apk add --no-cache libc6-compat openssl

WORKDIR /app

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && \
    corepack prepare pnpm@12.5.1 --activate

COPY docker/migrator/package.json \
    docker/migrator/pnpm-lock.yaml \
    docker/migrator/pnpm-workspace.yaml \
    ./

RUN pnpm install --prod --frozen-lockfile

COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma/migrations ./prisma/migrations
COPY prisma.migrate.config.ts ./prisma.config.ts

CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]


# ============================================================
# 2. Builder
# ============================================================

FROM node:20-alpine AS builder

RUN apk add --no-cache libc6-compat openssl

WORKDIR /app

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && \
    corepack prepare pnpm@12.5.1 --activate

# Reuse installed dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy application
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# Build Next.js
RUN --mount=type=secret,id=DATABASE_URL,env=DATABASE_URL \
    --mount=type=secret,id=BETTER_AUTH_SECRET,env=BETTER_AUTH_SECRET \
    --mount=type=secret,id=BETTER_AUTH_URL,env=BETTER_AUTH_URL \
    --mount=type=secret,id=AUTH_TRUST_HOST,env=AUTH_TRUST_HOST \
    --mount=type=secret,id=GTM_ID,env=GTM_ID \
    --mount=type=secret,id=GA_MEASUREMENT_ID,env=GA_MEASUREMENT_ID \
    --mount=type=secret,id=RUSTFS_ACCESS_KEY,env=RUSTFS_ACCESS_KEY \
    --mount=type=secret,id=RUSTFS_SECRET_KEY,env=RUSTFS_SECRET_KEY \
    --mount=type=secret,id=RUSTFS_ENDPOINT,env=RUSTFS_ENDPOINT \
    --mount=type=secret,id=RUSTFS_BUCKET,env=RUSTFS_BUCKET \
    --mount=type=secret,id=RUSTFS_PUBLIC_URL,env=RUSTFS_PUBLIC_URL \
    --mount=type=secret,id=RUSTFS_REGION,env=RUSTFS_REGION \
    pnpm run build

# ============================================================
# 3. Production Runner
# ============================================================

FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache openssl libc6-compat

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs


# ------------------------------------------------------------
# Next.js standalone
# ------------------------------------------------------------

COPY --from=builder \
    /app/public ./public

COPY --from=builder \
    --chown=nextjs:nodejs \
    /app/.next/standalone ./

COPY --from=builder \
    --chown=nextjs:nodejs \
    /app/.next/static ./.next/static


# ------------------------------------------------------------
# Runtime
# ------------------------------------------------------------

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]