FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY prisma prisma
RUN npm install
COPY . .
RUN npm run db:generate && npm run build -w @clinicops/shared && npm run build -w @clinicops/api
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "@clinicops/api"]
