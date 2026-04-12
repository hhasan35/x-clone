FROM node:20-alpine
WORKDIR /app
# Copy schema.cql from repo root (build context = repo root)
COPY schema.cql ./schema.cql
COPY backend/package*.json ./
RUN npm install --production
COPY backend/ .
EXPOSE 3000
CMD ["node", "src/server.js"]
