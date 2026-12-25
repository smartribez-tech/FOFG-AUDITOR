# Use official Node.js LTS image
FROM node:20-slim

# Create app directory
WORKDIR /app

# Install app dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy application source
COPY . .

# Build frontend and compile TypeScript
RUN npm run build

# Expose port 3000 (Cloud Run expects PORT environment variable)
ENV PORT=3000
EXPOSE 3000

# Start the Node.js server
CMD [ "npm", "start" ]
