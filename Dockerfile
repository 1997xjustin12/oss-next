# syntax=docker/dockerfile:1.7
#
# Production image for the storefront: `next build` with `output: 'standalone'`,
# served by the plain Node server Next generates (server.js). No Vercel needed.
#
# Build (env file is mounted as a BuildKit secret — never copied into a layer):
#   docker build --secret id=env,src=.env \
#     --build-arg ENV_FINGERPRINT=$(sha256sum .env | cut -c1-16) \
#     --build-arg GIT_COMMIT=$(git rev-parse --short HEAD) -t onsitevercel/onsite-image:<store> .
# Run (server-side env at runtime):
#   docker run --env-file .env -p 3000:3000 onsitevercel/onsite-image:<store>
#
# Deployed with the onsitestorage-deployment repo (Docker Compose + nginx).

ARG NODE_VERSION=22.21.1

# ---- deps: install node_modules from the lockfile -------------------------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
# Playwright is a devDependency for e2e tests only; no browsers in this image.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ---- build: next build -----------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The env file is needed at build time: NEXT_PUBLIC_* values are inlined into
# the client bundle, and Cache Components prerenders pages against the backend.
# It is mounted as .env.production for this one RUN only. Next copies .env*
# files into the standalone output, so they are deleted in the same step —
# otherwise the secrets would land in the image.
#
# BuildKit leaves secret contents out of the cache key, so editing the env file
# alone would reuse the previous build (old NEXT_PUBLIC_* values baked in).
# Pass a hash of the env file as ENV_FINGERPRINT so a changed file rebuilds:
#   --build-arg ENV_FINGERPRINT=$(sha256sum .env | cut -c1-16)
ARG ENV_FINGERPRINT=unset
RUN echo "env fingerprint: ${ENV_FINGERPRINT}"
RUN --mount=type=secret,id=env,target=/app/.env.production,required=true \
    --mount=type=cache,target=/app/.next/cache \
    npm run build \
 && rm -f .next/standalone/.env*

# ---- runtime: minimal image, non-root ------------------------------------
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# The commit /api/health reports, so anyone can see which build is live. The
# build context leaves out .git, so it has to be passed in; unset reports null.
# Declared here, in the last stage, so a new commit only rebuilds this stage.
ARG GIT_COMMIT=""
ENV GIT_COMMIT=${GIT_COMMIT}

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public
# Writable cache dir for ISR / image optimization.
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next/cache

USER nextjs
EXPOSE 3000

# Through the proxy (app/api/proxy-health/route.ts), not /api/health, which the
# proxy skips: on 2026-12-23 the proxy hung on a stalled Redis read for hours
# while /api/health still answered, so the container looked healthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/proxy-health" >/dev/null || exit 1

CMD ["node", "server.js"]
