# Stage 1: Build the Nx React web app
FROM node:22-alpine AS builder

WORKDIR /app

# Skip downloading Cypress binary during npm ci in CI/Docker builds
ENV CYPRESS_INSTALL_BINARY=0 \
    NX_DAEMON=false

# Copy dependency manifests first for better layer caching
COPY package.json package-lock.json ./
COPY web/package.json ./web/

RUN npm ci

# Copy workspace config and sources (includes web/.env if present for webpack DefinePlugin)
COPY nx.json tsconfig.base.json tsconfig.json ./
COPY web ./web
COPY web-e2e ./web-e2e

ENV NODE_ENV=production

RUN npm run build

# Stage 2: Minimal runtime image serving static assets via Nginx
FROM nginx:alpine-slim AS runner

# Remove default nginx config and use SPA-aware config
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled static bundle from builder stage
COPY --from=builder /app/web/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
