FROM oven/bun:1-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM node:22-alpine3.22 AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules node_modules
COPY . .
# sharp is only for next/image, which tuneboard has none of
RUN node_modules/.bin/next build && rm -rf .next/standalone/node_modules/sharp .next/standalone/node_modules/@img

# the server needs node alone: no npm, no yarn
FROM alpine:3.22
RUN apk add --no-cache libstdc++ && adduser -D -u 1000 node
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 TUNEBOARD_DB=/data/tuneboard.db HOSTNAME=0.0.0.0 PORT=6767
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static .next/static
COPY --from=build /app/embed embed
COPY --from=build /app/LICENSE ./
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 6767
HEALTHCHECK --interval=30s --timeout=5s CMD ["node", "-e", "fetch('http://127.0.0.1:6767/login').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
