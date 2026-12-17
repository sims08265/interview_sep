# API Watchdog (Express + SQLite)
#
# node:24-slim : Node LTS sur Debian, image légère.
FROM node:24-slim

WORKDIR /app

# Dépendances d'abord : cette couche reste en cache tant que package*.json
# ne change pas, donc modifier le code ne relance pas l'installation.
# --ignore-scripts : better-sqlite3 13 embarque ses binaires précompilés
# (prebuilds/linux-x64.node) ; son script d'installation tenterait inutilement
# une compilation (node-gyp, qui exige Python et un compilateur absents de l'image).
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY . .

# La base est dans /data, monté en volume par docker-compose :
# l'historique survit aux redémarrages et à « docker compose down ».
ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/data/watchdog.db
RUN mkdir -p /data && chown node:node /data

# L'API n'a pas besoin des droits root.
USER node

EXPOSE 3000

# Le conteneur est « healthy » quand l'API répond (pas de curl dans l'image : on utilise Node).
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + process.env.PORT + '/monitors').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
