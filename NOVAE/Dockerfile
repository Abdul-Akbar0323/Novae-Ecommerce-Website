FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/ ./
RUN npm ci && npm run db:generate && npm run build && mkdir -p uploads && chown -R node:node /app
COPY --from=frontend /app/frontend/dist /app/frontend/dist
COPY frontend/src/lib/api.ts frontend/src/lib/cart-actions.ts /app/frontend/src/lib/
USER node
EXPOSE 3001
CMD ["sh", "-c", "npm run db:migrate && npm run db:seed && npm start"]
