# Runtime image (TS executed via tsx)
FROM node:20-alpine

WORKDIR /app

# Install dependencies (including dev for tsx/ts)
COPY package*.json ./
COPY tsconfig.json ./
COPY drizzle.config.ts ./
RUN npm install && npm cache clean --force

# Copy source code and migrations
COPY src ./src
COPY drizzle ./drizzle

# Install chromium for Puppeteer (if needed)
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set Puppeteer to use installed chromium
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
ENV NODE_ENV=production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 5000

# Correct health check path
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health/ping', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application with tsx
CMD ["npx", "tsx", "src/index.ts"]

