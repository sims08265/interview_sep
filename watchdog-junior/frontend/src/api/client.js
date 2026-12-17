/**
 * Seule porte d'entrée vers le backend : les composants n'appellent jamais
 * fetch directement. Si l'URL ou le format des erreurs change, tout se
 * modifie ici.
 *
 * VITE_API_URL est injectée par Vite au moment du build (voir le Dockerfile
 * du frontend) ; en développement, on vise le backend local.
 */
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

// Au-delà, on considère le backend comme injoignable plutôt que d'attendre indéfiniment.
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Appelle l'API et renvoie le JSON de la réponse.
 * Lance une Error dont le message est directement affichable :
 * le message renvoyé par le backend ({ error }) ou « Backend injoignable ».
 */
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...options,
    });
  } catch {
    // fetch ne rejette qu'en cas d'échec réseau : backend arrêté, délai dépassé, hors ligne…
    throw new Error('Backend injoignable');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error || `Erreur serveur (${res.status})`);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

/** GET /monitors : sites surveillés, avec leur statut et leur dernier log. */
export function getMonitors() {
  return request('/monitors');
}

/** GET /logs/:id : renvoie { monitor, logs } (100 derniers logs, le plus récent en premier). */
export function getLogs(id) {
  return request(`/logs/${encodeURIComponent(id)}`);
}

/** GET /stats : renvoie { global, monitors }. */
export function getStats() {
  return request('/stats');
}

/** POST /monitors : ajoute un site, qui est vérifié immédiatement par le backend. */
export function createMonitor({ name, url, interval_sec }) {
  return request('/monitors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, url, interval_sec }),
  });
}
