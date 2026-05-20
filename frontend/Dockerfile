FROM node:20-alpine

WORKDIR /app

# Copy configuration files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm install

# Copy application source
COPY . .

# Expose Metro server web port
EXPOSE 8081

# Start the Expo web developer server bound to all network interfaces
CMD ["npx", "expo", "start", "--web", "--port", "8081", "--non-interactive"]
