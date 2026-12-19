# File: Dockerfile
# Purpose: The front-end image for staging / demo servers (Step 45): `next build` with standalone output, then a small runtime with only the
#          server, its traced packages, the static files and public/. Runs as the non-root user "node". Settings come from the environment at
#          run time (API_URL, APP_URL, QR_BASE_URL, DEMO_MODE, COOKIE_SECURE) — nothing secret is baked in.
# Build: docker build -t iprotek-web .

# ---------- Build ----------
FROM node:24.12.0-alpine3.22 AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Packages first, so a code change doesn't reinstall them
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---------- Runtime ----------
FROM node:24.12.0-alpine3.22 AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
# The standalone server (server.js + only the packages it uses), then the files it serves as they are
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# Healthy = the server answers (the login page needs no API call to load)
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD wget -qO /dev/null http://127.0.0.1:3000/login || exit 1
CMD ["node", "server.js"]
