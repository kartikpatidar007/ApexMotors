FROM node:22-bookworm-slim AS base
WORKDIR /app

# Install dependencies cleanly
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

# Build Strapi admin panel and TypeScript source
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
RUN npm run build

# Production runtime image
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1337

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/database ./database
COPY --from=builder /app/config ./config
COPY --from=builder /app/src ./src

RUN mkdir -p /app/public/uploads /app/.tmp

EXPOSE 1337

CMD ["npm", "run", "start"]
