# 🐶 Watchdog

Watchdog surveille la disponibilité des sites de SEPEFREI. Il vérifie chaque site à intervalle régulier, signale les pannes, conserve l'historique et calcule des statistiques de disponibilité.

![Accueil](docs/screenshots/accueil.png)

## Lancement rapide

### Avec Docker (recommandé)

```bash
docker compose up --build
```

- Interface : <http://localhost:8080>
- API : <http://localhost:3000>

Les 6 sites passent de ⏳ à 🟢 (ou 🔴) en quelques secondes. Pour arrêter : `docker compose down`. L'historique est conservé dans le volume `watchdog-data` ; pour l'effacer aussi : `docker compose down -v`.

### Sans Docker (Node.js 22 ou plus récent)

```bash
# Terminal 1 : API sur http://localhost:3000
cd backend
npm install
npm start

# Terminal 2 : interface sur http://localhost:5173
cd frontend
npm install
npm run dev
```

### Tests et qualité

```bash
cd backend && npm test      # 12 tests : Jest + Supertest
cd frontend && npm test     # 25 tests : Vitest + Testing Library
cd frontend && npm run lint # ESLint
```

## Architecture

```text
 Navigateur
     │  React (Vite) : rafraîchit les données toutes les 10 s
     ▼
 API REST Express (:3000) ──────► SQLite (watchdog.db)
                                      ▲
 Planificateur : un setInterval ──────┘  enregistre chaque vérification
 par site, qui appelle les URL surveillées
```

```text
watchdog-junior/
├── backend/
│   ├── app.js             # application Express (routes, CORS, 404), sans démarrage du serveur
│   ├── server.js          # démarre le planificateur et le serveur HTTP
│   ├── db.js              # schéma SQLite et sites initiaux
│   ├── routes/            # /monitors, /logs, /stats
│   ├── services/          # ping.js (vérification HTTP), stats.js (calculs purs)
│   ├── jobs/scheduler.js  # une vérification périodique par site
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── api/client.js  # seul point d'accès au backend
│   │   ├── components/    # Layout, MonitorTable, AddMonitorForm, ResponseTimeChart…
│   │   ├── views/         # HomeView, MonitorDetailView, StatsView (une par route)
│   │   ├── hooks/         # usePolling (rafraîchissement automatique)
│   │   ├── utils/         # formatage et détection des pannes (fonctions pures)
│   │   └── tests/
│   └── nginx.conf         # service des fichiers statiques en production
├── docs/screenshots/
├── docker-compose.yml
└── .env.example
```

### Pages

| Route | Contenu |
|---|---|
| `/` | Sites surveillés (nom, URL, statut 🟢 🔴 ⏳, dernier temps de réponse, dernière vérification) et formulaire d'ajout |
| `/monitors/:id` | Historique d'un site : résumé, graphique du temps de réponse et tableau des 100 dernières vérifications |
| `/stats` | Statistiques globales et par site |

## API

| Méthode | Route | Réponse | Erreurs |
|---|---|---|---|
| `GET` | `/monitors` | Liste des sites, avec `status` (`up`, `down` ou `pending`) et `last_log` | — |
| `POST` | `/monitors` | Crée un site à partir de `{ name, url, interval_sec }` (`interval_sec` ≥ 10, 60 par défaut) et le vérifie aussitôt : `201` et le site créé | `400` : nom vide, URL invalide ou non http(s), intervalle invalide |
| `GET` | `/logs/:id` | `{ monitor, logs }` : les 100 dernières vérifications, la plus récente en premier | `400` : identifiant invalide ; `404` : site inconnu |
| `GET` | `/stats` | `{ global, monitors }` : disponibilité, temps de panne, interruptions, temps de réponse moyen | — |

Les erreurs sont renvoyées au format `{ "error": "message" }`. L'interface affiche ce message tel quel.

## Choix techniques

**Backend**

- **SQLite (better-sqlite3) plutôt qu'un fichier JSON** : les écritures concurrentes sont sûres, l'historique se lit avec de simples requêtes SQL et il n'y a aucun serveur à installer. Les statistiques sont calculées par une fonction pure (`services/stats.js`), testée unitairement.
- **`fetch` avec un délai de 5 s** (AbortController) : un site qui ne répond pas ne bloque jamais le planificateur.
- **Définition de « en panne »** : pas de réponse, délai dépassé, erreur réseau, DNS ou TLS, ou code 5xx. Un 401, un 403 ou un 404 signifie que le serveur répond : le site est donc considéré comme en ligne.
- **Un `setInterval` par site** : chaque site garde la fréquence choisie à l'ajout. Un nouveau site est vérifié immédiatement, sans attendre le premier intervalle.
- **`app.js` séparé de `server.js`** : les tests d'API utilisent l'application Express directement, avec Supertest, sans ouvrir de port.
- **Tests isolés** : la base est en mémoire (`DB_PATH=:memory:`) et le ping est simulé (`jest.mock`). Les tests sont rapides et ne dépendent pas d'Internet.

**Frontend**

- **React + React Router**, organisés en `views/` (une par route), `components/`, `api/`, `hooks/` et `utils/`.
- **Un seul client API** (`src/api/client.js`) : les composants n'appellent jamais `fetch`. L'URL de l'API vient de `VITE_API_URL`.
- **Le Layout est la route parente** : il charge la liste des sites et la transmet aux pages par `<Outlet context>`. Il reste affiché sur toutes les pages, donc les alertes fonctionnent partout.
- **Polling toutes les 10 s plutôt que WebSocket** : c'est plus simple et suffisant pour un outil interne dont les vérifications ont lieu toutes les minutes. Le hook `usePolling` arrête l'intervalle au démontage et ignore les réponses arrivées trop tard.
- **Graphique en SVG, sans bibliothèque** : une seule courbe, interrompue sur les échecs et sur les trous de données. Une infobulle s'affiche au survol et au clavier. Le tableau reste la source complète.
- **Accessibilité** : le statut est toujours écrit en toutes lettres à côté de l'emoji, chaque champ a un `<label>` et les erreurs utilisent `role="alert"`.
- **Vite 7 et Rollup en WebAssembly** (`overrides` dans `frontend/package.json`) : sur le poste de développement (Windows avec Smart App Control), les binaires natifs de Vite 8 (Rolldown) et de Rollup sont bloqués. La version WebAssembly fonctionne partout ; le build est seulement un peu plus lent.

**Docker**

- **Backend** sur `node:24-slim`, avec les seules dépendances de production, un utilisateur non root et un healthcheck. La base est dans le volume `/data`.
- **`npm ci --ignore-scripts`** (et `backend/.npmrc`) : better-sqlite3 fournit ses binaires précompilés. Son script d'installation lancerait une compilation `node-gyp` inutile, qui échoue sans Python ni compilateur.
- **Frontend en deux étapes** : Node compile l'application, puis nginx sans droits root sert les fichiers statiques. `try_files … /index.html` évite une 404 quand on recharge `/stats`.
- **`VITE_API_URL=http://localhost:3000`, et non `backend:3000`** : c'est le navigateur de l'utilisateur qui appelle l'API, pas le conteneur frontend.

## Limites assumées

- **Temps de panne estimé** : il vaut le nombre de vérifications en échec × l'intervalle du site. Il n'est pas mesuré à la seconde près.
- **Interruptions** : le compteur ne retient que les passages observés de « en ligne » à « hors ligne ». Un site en panne dès sa première vérification compte donc 0 interruption, bien que son temps de panne augmente.
- **Dates** : elles sont stockées en UTC et affichées dans le fuseau du navigateur.
- **Gestion des sites** : il n'y a pas d'authentification, ni de suppression ou de modification de site.
- **Historique** : les logs s'accumulent sans nettoyage (une rétention de 30 jours serait à prévoir), et la page d'un site n'affiche que les 100 dernières vérifications.
- **Code HTTP des erreurs 5xx** : il n'est pas conservé, `status_code` vaut `null`. La cause d'un échec (DNS, délai, TLS, 5xx) n'est pas enregistrée non plus.
- **plausible.sepefrei.fr** apparaît hors ligne parce que le domaine ne se résout pas en DNS (NXDOMAIN) au moment du développement. Watchdog signale donc une panne réelle, pas un faux positif.

## Terminé / non terminé

| Fonctionnalité | État |
|---|---|
| API REST (4 routes) et validation des entrées | ✅ Terminé |
| Planificateur : une vérification par site, à sa fréquence | ✅ Terminé |
| Stockage SQLite | ✅ Terminé |
| Accueil : liste des sites et statut 🟢 🔴 ⏳ | ✅ Terminé |
| Ajout d'un site (nom, URL, fréquence) | ✅ Terminé |
| Historique d'un site : tableau et graphique | ✅ Terminé |
| Page de statistiques globales et par site | ✅ Terminé |
| Tests backend : unitaires et API (12) | ✅ Terminé |
| Tests frontend : formulaire, affichage, alertes, fonctions pures (25) | ✅ Terminé |
| Dockerfile backend et frontend, docker-compose | ✅ Terminé (testé avec `docker compose up --build`) |
| Bonus : rafraîchissement automatique (polling 10 s) | ✅ Terminé |
| Bonus : notification visuelle (bandeau), sonore (bip optionnel) et titre de l'onglet | ✅ Terminé |
| Bonus : temps de réponse moyen (par site et global) | ✅ Terminé |
| Bonus : détection des certificats expirés | ❌ Non terminé |
| Suppression et modification de sites, authentification | ❌ Non terminé (hors cahier des charges) |

### Au-delà du cahier des charges

- Graphique du temps de réponse, avec infobulle au survol et au clavier.
- Titre de l'onglet qui affiche le nombre de sites hors ligne, visible même en arrière-plan.
- Healthcheck Docker, conteneurs sans root, historique persistant dans un volume.

## Pistes d'amélioration

- **Certificats TLS** : contrôler la date d'expiration et alerter quelques jours avant.
- **Alertes externes** : e-mail, Slack ou Discord, par exemple via un webhook n8n.
- **Temps réel** : WebSocket ou Server-Sent Events, au lieu du polling.
- **Gestion des sites** : suppression, modification, mise en pause et authentification.
- **Historique** : rétention, agrégation par heure ou par jour, pagination.
- **Diagnostic** : enregistrer la cause d'échec (DNS, délai, TLS, code 5xx).
- **Intégration continue** : lint, tests et build des images à chaque push.

## Captures d'écran

**Historique d'un site.** La courbe s'interrompt lorsque le backend était arrêté : il n'y a pas de données sur ces périodes.

![Historique d'un site](docs/screenshots/historique.png)

**Statistiques**

![Statistiques](docs/screenshots/statistiques.png)
