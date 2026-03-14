FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci
RUN npx prisma generate
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache postgresql-client
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci
RUN npx prisma generate
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY seeds ./seeds
COPY src ./src
COPY tsconfig.json ./
COPY entrypoint.sh ./
RUN sed -i 's/\r//' entrypoint.sh && chmod +x entrypoint.sh
EXPOSE 4000
ENTRYPOINT ["./entrypoint.sh"]
