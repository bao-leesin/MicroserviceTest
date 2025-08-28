FROM node:20-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* yarn.lock* ./
RUN if [ -f yarn.lock ]; then yarn install; \
    elif [ -f package-lock.json ]; then npm ci; \
    else npm i; fi

COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/package.json /app/package-lock.json* /app/yarn.lock* ./
RUN if [ -f yarn.lock ]; then yarn install --production; \
    elif [ -f package-lock.json ]; then npm ci --omit=dev; \
    else npm i --only=production; fi
COPY --from=base /app/dist ./dist
COPY --from=base /app/.env* ./
EXPOSE 5003
CMD ["node", "dist/main.js"]
