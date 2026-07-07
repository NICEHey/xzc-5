FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache openssl

ENV OPENSSL_CONF=/etc/ssl/

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install
RUN npx prisma generate

COPY . .

RUN npm run build
RUN mkdir -p uploads

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
