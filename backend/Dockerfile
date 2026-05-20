FROM node:20-alpine

# Install openssl for Prisma database engine compatibility in Alpine
RUN apk add --no-cache openssl

WORKDIR /app

# Copy configuration files relative to repository root build context
COPY backend/package*.json ./
COPY backend/tsconfig.json ./

# Copy Prisma schema first so that the postinstall script runs successfully during npm install
COPY backend/prisma ./prisma

# Install dependencies
RUN npm install

# Copy source code and the submission.json (for seeding)
COPY backend/src ./src
COPY submission.json ./submission.json

# Build the TypeScript project
RUN npm run build

# Expose backend port
EXPOSE 4000

# Start script: push DB schema (to postgres), run seeding, and start server
CMD ["sh", "-c", "npx prisma db push && npx tsx src/seed.ts && npm run start"]
