FROM popiplug-ai-frontend-base:local

USER root
WORKDIR /app

RUN rm -rf /app/node_modules /app/.next /app/dist /app/package-lock.json

COPY package*.json ./
RUN npm install --unsafe-perm

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
