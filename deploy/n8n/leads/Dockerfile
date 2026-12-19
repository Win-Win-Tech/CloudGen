FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs logic.mjs whatsapp.mjs aiVideo.mjs countryPricing.mjs ./
COPY data ./data
ENV NODE_ENV=production
EXPOSE 8787
CMD ["node", "server.mjs"]
