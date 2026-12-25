# syntax=docker/dockerfile:1

# QueryPath — Node-hosted mode (Next.js server + local SQLite progress file).
# Build:  docker build -t querypath .
# Run:    docker run -p 3000:3000 -v querypath-data:/data querypath
# The /data volume holds querypath.db (plus its WAL/SHM sidecars).

FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Builds the SQL worker + WASM assets, then the Next.js server bundle.
RUN npm run build \
  && npm prune --omit=dev \
  && rm -rf .next/cache

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    QUERYPATH_DB=/data/querypath.db

RUN mkdir -p /data && chown node:node /data

COPY --from=builder --chown=node:node /app ./

USER node
VOLUME ["/data"]
EXPOSE 3000

# `next start` listens on 0.0.0.0 and respects the PORT environment variable.
CMD ["npm", "run", "start"]
