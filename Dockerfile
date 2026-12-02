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

# Copy workspace config and sources
COPY nx.json tsconfig.base.json tsconfig.json ./
COPY web ./web
COPY web-e2e ./web-e2e

ARG FIREBASE_API_KEY
ARG FIREBASE_AUTH_DOMAIN
ARG FIREBASE_PROJECT_ID
ARG FIREBASE_STORAGE_BUCKET
ARG FIREBASE_MESSAGING_SENDER_ID
ARG FIREBASE_APP_ID
ARG FIREBASE_ADMIN_UID

ENV NODE_ENV=production \
    FIREBASE_API_KEY=$FIREBASE_API_KEY \
    FIREBASE_AUTH_DOMAIN=$FIREBASE_AUTH_DOMAIN \
    FIREBASE_PROJECT_ID=$FIREBASE_PROJECT_ID \
    FIREBASE_STORAGE_BUCKET=$FIREBASE_STORAGE_BUCKET \
    FIREBASE_MESSAGING_SENDER_ID=$FIREBASE_MESSAGING_SENDER_ID \
    FIREBASE_APP_ID=$FIREBASE_APP_ID \
    FIREBASE_ADMIN_UID=$FIREBASE_ADMIN_UID

RUN npm run build

# Stage 2: Minimal runtime image serving static assets via Nginx
FROM nginx:alpine-slim AS runner

# Remove default nginx config and use SPA-aware config
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled static bundle from builder stage
COPY --from=builder /app/web/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
