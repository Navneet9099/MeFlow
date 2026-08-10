# ============================================================
# Stage 1 — Build the React/Vite frontend
# ============================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Install client dependencies (layer-cached until package.json changes)
COPY client/package*.json ./client/
RUN cd client && npm ci

# Copy client source and build
COPY client/ ./client/
RUN cd client && npm run build

# ============================================================
# Stage 2 — Production image
# ============================================================
FROM node:20-alpine AS final

# Set production mode so Express serves the static frontend
ENV NODE_ENV=production

WORKDIR /app

# Install server production dependencies only
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

# Copy server source
COPY server/ ./server/

# Copy built frontend from the builder stage
COPY --from=builder /app/client/dist ./client/dist

WORKDIR /app/server

EXPOSE 8080

CMD ["node", "index.js"]
