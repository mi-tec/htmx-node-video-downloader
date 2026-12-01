FROM node:lts-alpine

RUN apk add --no-cache python3 py3-pip ffmpeg ca-certificates \
    && pip3 install --no-cache-dir --break-system-packages 'yt-dlp[default]'

ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --chown=node:node . .
RUN mkdir -p /tmp/clipdrop && chown -R node:node /tmp/clipdrop

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
