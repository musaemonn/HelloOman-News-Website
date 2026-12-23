FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY draw.mjs ./
CMD ["node", "draw.mjs"]
