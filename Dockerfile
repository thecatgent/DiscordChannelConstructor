FROM node:20-bookworm-slim AS build

WORKDIR /app
COPY package*.json tsconfig.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN npm install
COPY src ./src
COPY locales ./locales
RUN npm run build

FROM node:20-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package*.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && npm install --omit=dev \
  && apt-get purge -y --auto-remove python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/dist ./dist
COPY --from=build /app/locales ./locales
COPY src/presets ./dist/presets

VOLUME ["/data"]
ENV DATABASE_PATH=/data/bot.db

CMD ["node", "dist/index.js"]
