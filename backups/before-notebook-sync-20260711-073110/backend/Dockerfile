FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache ffmpeg poppler-utils wget
COPY package.json ./
RUN npm install
COPY . .
RUN npx prisma generate
EXPOSE 4000
CMD ["sh", "-c", "npx prisma db push && node src/server.js"]
