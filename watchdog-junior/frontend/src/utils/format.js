/**
 * Fonctions pures de formatage et de calcul pour l'affichage.
 * Aucune dépendance à React : elles se testent directement.
 */

const numberFr = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Le backend stocke les dates en UTC au format SQLite « AAAA-MM-JJ HH:MM:SS »,
 * sans fuseau. Sans le « Z » ajouté ici, le navigateur les lirait en heure locale.
 * @param {string | null | undefined} value
 * @returns {Date | null}
 */
export function parseUtcDate(value) {
  if (!value) return null;
  const iso = value.includes('T') ? value : value.replace(' ', 'T');
  const hasTimezone = /(Z|[+-]\d{2}:?\d{2})$/i.test(iso);
  const date = new Date(hasTimezone ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date et heure locales (« 17/12/2026 10:29:04 »), ou « — » si absente. */
export function formatDateTime(value) {
  const date = parseUtcDate(value);
  return date ? date.toLocaleString('fr-FR') : '—';
}

/** « 312 ms », « 1 104 ms », ou « — » si la valeur est absente. */
export function formatMs(ms) {
  return typeof ms === 'number' && Number.isFinite(ms) ? `${numberFr.format(Math.round(ms))} ms` : '—';
}

/** « 99,5 % », ou « — » si la valeur est absente. */
export function formatPct(pct) {
  return typeof pct === 'number' && Number.isFinite(pct) ? `${numberFr.format(pct)} %` : '—';
}

/**
 * Durée lisible, limitée aux deux unités les plus significatives :
 * 45 → « 45 s », 90 → « 1 min 30 s », 3660 → « 1 h 1 min », 90000 → « 1 j 1 h ».
 * @param {number} sec
 */
export function formatDuration(sec) {
  const total = Math.round(Number(sec));
  if (!Number.isFinite(total) || total <= 0) return '0 s';

  const units = [
    ['j', 86400],
    ['h', 3600],
    ['min', 60],
    ['s', 1],
  ];

  let rest = total;
  const parts = units.map(([label, size]) => {
    const value = Math.floor(rest / size);
    rest -= value * size;
    return [value, label];
  });

  const first = parts.findIndex(([value]) => value > 0);
  return parts
    .slice(first, first + 2)
    .filter(([value]) => value > 0)
    .map(([value, label]) => `${value} ${label}`)
    .join(' ');
}

/**
 * Résumé d'une série de logs (ceux affichés sur la page d'un site).
 * Comme le backend, le temps moyen ne compte que les vérifications réussies :
 * pour un site en panne, la « durée » mesure le temps avant l'échec.
 * @param {Array<{ status: 'up' | 'down', response_ms: number | null }>} logs
 * @returns {{ count: number, uptimePct: number | null, avgResponseMs: number | null }}
 */
export function summarizeLogs(logs = []) {
  const count = logs.length;
  if (count === 0) return { count: 0, uptimePct: null, avgResponseMs: null };

  const upLogs = logs.filter((log) => log.status === 'up');
  const timed = upLogs.filter((log) => typeof log.response_ms === 'number');
  const avgResponseMs = timed.length
    ? Math.round(timed.reduce((sum, log) => sum + log.response_ms, 0) / timed.length)
    : null;

  return {
    count,
    uptimePct: Number(((upLogs.length / count) * 100).toFixed(2)),
    avgResponseMs,
  };
}
