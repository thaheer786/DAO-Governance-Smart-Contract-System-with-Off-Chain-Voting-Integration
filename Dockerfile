# Use Node.js LTS version
FROM node:18-alpine

# Install required dependencies
RUN apk add --no-cache git python3 make g++

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy project files
COPY . .

# Expose Hardhat node port
EXPOSE 8545

# Default command
CMD ["npx", "hardhat", "node"]
