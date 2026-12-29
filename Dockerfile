FROM node:24.24.0-alpine AS frontend-build

WORKDIR /workspace/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24.24.0-alpine AS backend-dependencies

WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:24.24.0-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY --from=backend-dependencies /app/node_modules ./node_modules
COPY backend/package.json backend/package-lock.json ./
COPY backend/*.js ./
COPY backend/migrations/ ./migrations/
COPY --from=frontend-build /workspace/backend/public/ ./public/

USER node
EXPOSE 3000

CMD ["npm", "start"]
