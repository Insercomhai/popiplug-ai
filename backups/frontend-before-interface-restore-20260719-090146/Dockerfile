FROM popiplug-ai-frontend-base:local

USER root
WORKDIR /app

COPY package.json next.config.js ./
COPY app ./app
COPY components ./components
COPY lib ./lib
COPY public ./public

RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
