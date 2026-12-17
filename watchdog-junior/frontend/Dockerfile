# Frontend Watchdog : construction en deux étapes (multi-stage).
# L'image finale ne contient que nginx et des fichiers statiques
# (quelques dizaines de Mo au lieu de plusieurs centaines avec Node).

# ---- Étape 1 : compilation de l'application React ----
FROM node:24-slim AS build
WORKDIR /app

# --ignore-scripts : aucun script d'installation n'est nécessaire au build
# (même comportement qu'en local avec npm 11 et sa politique allowScripts).
COPY package*.json ./
RUN npm ci --ignore-scripts

COPY . .

# Vite inscrit l'URL de l'API dans le code au moment du build :
# c'est donc un argument de construction, pas une variable d'exécution.
ARG VITE_API_URL=http://localhost:3000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---- Étape 2 : service des fichiers statiques ----
# Variante officielle de nginx qui tourne sans les droits root (écoute sur 8080).
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
