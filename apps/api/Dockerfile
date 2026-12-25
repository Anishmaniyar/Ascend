# syntax=docker/dockerfile:1

# --- base: shared runtime prerequisites ---
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

# --- deps: install dependencies (build tools for native modules like bcrypt) ---
FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# --- build: generate the Prisma client against the schema ---
FROM deps AS build
COPY prisma ./prisma
COPY src ./src
COPY scripts ./scripts
COPY swagger ./swagger
RUN npx prisma generate --config ./src/config/prisma.config.js

# --- runtime ---
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/swagger ./swagger
COPY package.json ./
EXPOSE 5000
# In production apply committed migrations before booting so the database
# schema never drifts behind the Prisma client baked into the image.
CMD ["sh", "-c", "if [ \"$NODE_ENV\" = \"production\" ]; then npx prisma migrate deploy --config ./src/config/prisma.config.js || exit 1; fi; exec node src/server.js"]
