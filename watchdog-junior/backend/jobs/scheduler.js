const db = require('../db');
const { pingUrl } = require('../services/ping');

// Map<monitorId, NodeJS.Timeout>
const timers = new Map();

const insertLogStmt = db.prepare(`
  INSERT INTO logs (monitor_id, status, status_code, response_ms)
  VALUES (@monitor_id, @status, @status_code, @response_ms)
`);

const selectAllMonitorsStmt = db.prepare(
  'SELECT id, name, url, interval_sec FROM monitors ORDER BY id ASC'
);

/**
 * Exécute un ping sur un moniteur et enregistre le résultat dans logs.
 * @param {{ id: number, name?: string, url: string, interval_sec?: number }} monitor
 */
async function checkMonitor(monitor) {
  try {
    if (!monitor || !monitor.id || !monitor.url) {
      return null;
    }

    const result = await pingUrl(monitor.url);

    const entry = {
      monitor_id: monitor.id,
      status: result.status,
      status_code: result.statusCode,
      response_ms: result.responseMs,
    };

    insertLogStmt.run(entry);
    return entry;
  } catch (err) {
    console.error(
      `[scheduler] Erreur lors de la vérification du moniteur ${monitor?.id ?? 'inconnu'} (${monitor?.url ?? 'URL manquante'}) :`,
      err
    );
    return null;
  }
}

/**
 * Lance une vérification immédiate puis planifie un intervalle régulier.
 * @param {{ id: number, name?: string, url: string, interval_sec: number }} monitor
 */
function scheduleMonitor(monitor) {
  if (!monitor || !monitor.id) {
    return;
  }

  // Évite les doublons si le moniteur est déjà planifié
  if (timers.has(monitor.id)) {
    clearInterval(timers.get(monitor.id));
    timers.delete(monitor.id);
  }

  const intervalSec =
    typeof monitor.interval_sec === 'number' && monitor.interval_sec >= 10
      ? monitor.interval_sec
      : 60;

  // Vérification immédiate (sans bloquer l'appelant)
  void checkMonitor(monitor);

  const timerId = setInterval(() => {
    void checkMonitor(monitor);
  }, intervalSec * 1000);

  // Permet à Node de sortir proprement si un processus test n'appelle pas stopScheduler()
  if (typeof timerId.unref === 'function') {
    timerId.unref();
  }

  timers.set(monitor.id, timerId);
}

/**
 * Démarre la planification pour tous les sites présents en base.
 */
function startScheduler() {
  const monitors = selectAllMonitorsStmt.all();
  for (const monitor of monitors) {
    scheduleMonitor(monitor);
  }
}

/**
 * Arrête tous les timers actifs.
 */
function stopScheduler() {
  for (const timerId of timers.values()) {
    clearInterval(timerId);
  }
  timers.clear();
}

module.exports = {
  checkMonitor,
  scheduleMonitor,
  startScheduler,
  stopScheduler,
};