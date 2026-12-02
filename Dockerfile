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

# Inject runtime FIREBASE_* env vars (e.g. Cloud Run Variables & Secrets) into index.html
CMD ["sh", "-c", "ENV_PAIRS=''; for k in FIREBASE_API_KEY FIREBASE_AUTH_DOMAIN FIREBASE_PROJECT_ID FIREBASE_STORAGE_BUCKET FIREBASE_MESSAGING_SENDER_ID FIREBASE_APP_ID FIREBASE_ADMIN_UID; do v=$(printenv \"$k\" 2>/dev/null || true); if [ -n \"$v\" ]; then esc=$(printf '%s' \"$v\" | sed 's/\\\\/\\\\\\\\/g; s/\"/\\\\\"/g' | tr -d '\\r\\n'); ENV_PAIRS=\"${ENV_PAIRS}\\\"${k}\\\":\\\"${esc}\\\",\"; fi; done; if [ -n \"$ENV_PAIRS\" ]; then safe=$(printf '%s' \"$ENV_PAIRS\" | sed 's/[\\\\&|]/\\\\&/g'); sed -i \"s|<script id=\\\"runtime-env\\\">.*</script>|<script id=\\\"runtime-env\\\">window.__ENV__={${safe}};</script>|\" /usr/share/nginx/html/index.html; fi; exec nginx -g 'daemon off;'"]
