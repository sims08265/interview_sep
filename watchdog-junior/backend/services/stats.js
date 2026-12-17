/**
 * Calcule les statistiques de disponibilité à partir d'une liste de logs.
 * Fonction pure (aucun accès base de données).
 *
 * @param {Array<{
 *   id?: number,
 *   checked_at?: string,
 *   status: 'up' | 'down',
 *   status_code?: number | null,
 *   response_ms?: number | null
 * }>} logs
 * @param {number} [intervalSec=60]
 */
function computeStats(logs = [], intervalSec = 60) {
  const safeLogs = Array.isArray(logs) ? logs : [];
  const safeInterval =
    typeof intervalSec === 'number' && Number.isFinite(intervalSec) && intervalSec > 0
      ? intervalSec
      : 60;

  const total = safeLogs.length;

  if (total === 0) {
    return {
      total: 0,
      upCount: 0,
      downCount: 0,
      uptimePct: 0,
      avgResponseMs: 0,
      downtimeSec: 0,
      interruptions: 0,
    };
  }

  // Tri chronologique croissant pour détecter les passages 'up' -> 'down'
  const sortedLogs = [...safeLogs].sort((a, b) => {
    const timeA = a.checked_at ? Date.parse(a.checked_at) : 0;
    const timeB = b.checked_at ? Date.parse(b.checked_at) : 0;

    if (timeA !== timeB) {
      return timeA - timeB;
    }
    return (a.id ?? 0) - (b.id ?? 0);
  });

  let upCount = 0;
  let downCount = 0;
  let responseSum = 0;
  let responseCount = 0;
  let interruptions = 0;

  for (let i = 0; i < sortedLogs.length; i += 1) {
    const current = sortedLogs[i];

    if (current.status === 'up') {
      upCount += 1;
      if (typeof current.response_ms === 'number' && Number.isFinite(current.response_ms)) {
        responseSum += current.response_ms;
        responseCount += 1;
      }
    } else if (current.status === 'down') {
      downCount += 1;

      if (i > 0 && sortedLogs[i - 1].status === 'up') {
        interruptions += 1;
      }
    }
  }

  const uptimePct = Number(((upCount / total) * 100).toFixed(2));
  const avgResponseMs =
    responseCount > 0 ? Math.round(responseSum / responseCount) : 0;
  const downtimeSec = downCount * safeInterval;

  return {
    total,
    upCount,
    downCount,
    uptimePct,
    avgResponseMs,
    downtimeSec,
    interruptions,
  };
}

module.exports = { computeStats };