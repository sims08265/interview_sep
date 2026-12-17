import { useMemo, useState } from 'react';
import { formatDateTime, formatMs, parseUtcDate } from '../utils/format';

// Dimensions du repère SVG (le graphique est ensuite mis à l'échelle en CSS).
const WIDTH = 800;
const HEIGHT = 220;
const MARGIN = { top: 12, right: 16, bottom: 28, left: 56 };
const PLOT_W = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = HEIGHT - MARGIN.top - MARGIN.bottom;

const COLORS = {
  line: '#2557c7',
  down: '#b42318',
  downBand: '#fdecea',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  crosshair: '#8a94a3',
  text: '#5f6b7a',
  surface: '#ffffff',
};

/** Pas « rond » (1, 2, 2,5, 5 ou 10 × 10^n) pour obtenir des graduations lisibles. */
function niceStep(rough) {
  const pow = 10 ** Math.floor(Math.log10(rough));
  const factor = [1, 2, 2.5, 5, 10].find((f) => rough / pow <= f);
  return factor * pow;
}

// Ancrage du texte des repères de temps : début, milieu, fin de l'axe.
const TIME_TICKS = [
  { fraction: 0, anchor: 'start' },
  { fraction: 0.5, anchor: 'middle' },
  { fraction: 1, anchor: 'end' },
];

function buildYTicks(maxValue) {
  const step = niceStep(maxValue / 4);
  const top = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  return { top, ticks };
}

/**
 * Prépare les points et les échelles. La courbe ne relie que des vérifications
 * réussies consécutives : elle s'interrompt sur un échec (pas de temps de réponse
 * pertinent) ou sur un trou dans les données (backend arrêté, par exemple).
 */
function buildModel(logs, intervalSec) {
  const points = [...logs]
    .reverse() // le backend renvoie le plus récent en premier
    .map((log) => ({ ...log, date: parseUtcDate(log.checked_at) }))
    .filter((p) => p.date);

  if (points.length < 2) return null;

  const t0 = points[0].date.getTime();
  const span = Math.max(points.at(-1).date.getTime() - t0, 1);
  const isMeasured = (p) => p.status === 'up' && typeof p.response_ms === 'number';
  const { top, ticks } = buildYTicks(
    Math.max(100, ...points.filter(isMeasured).map((p) => p.response_ms)),
  );

  const x = (date) => MARGIN.left + ((date.getTime() - t0) / span) * PLOT_W;
  const y = (value) => MARGIN.top + PLOT_H - (value / top) * PLOT_H;
  const maxGapMs = Math.max(intervalSec, 10) * 1000 * 3;

  const segments = [];
  let current = [];
  points.forEach((p, i) => {
    const hasGap = i > 0 && p.date - points[i - 1].date > maxGapMs;
    if (!isMeasured(p) || hasGap) {
      if (current.length) segments.push(current);
      current = [];
    }
    if (isMeasured(p)) current.push(p);
  });
  if (current.length) segments.push(current);

  // Largeur d'une bande « en échec » : la durée d'un intervalle, au moins 3 px.
  const bandWidth = Math.max(3, ((intervalSec * 1000) / span) * PLOT_W);
  const showDate = span > 20 * 3600 * 1000;
  // Repères de temps régulièrement espacés sur l'axe.
  const timeTicks = TIME_TICKS.map(({ fraction, anchor }) => ({
    date: new Date(t0 + fraction * span),
    anchor,
  }));
  const hasDown = points.some((p) => p.status === 'down');

  return { points, ticks, timeTicks, x, y, segments, bandWidth, showDate, hasDown };
}

function axisTime(date, showDate) {
  return showDate
    ? date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Temps de réponse d'un site au fil du temps (SVG, sans bibliothèque).
 * Survol ou flèches du clavier : un réticule s'aligne sur la vérification la plus proche.
 * Toutes les valeurs restent lisibles sans survol dans le tableau d'historique.
 *
 * @param {{ logs: Array<object>, intervalSec: number }} props
 */
export default function ResponseTimeChart({ logs, intervalSec }) {
  const model = useMemo(() => buildModel(logs, intervalSec), [logs, intervalSec]);
  const [activeIndex, setActiveIndex] = useState(null);

  if (!model) {
    return <p className="muted">Pas encore assez de vérifications pour tracer le graphique.</p>;
  }

  const { points, ticks, timeTicks, x, y, segments, bandWidth, showDate, hasDown } = model;
  const active = activeIndex !== null ? points[activeIndex] : null;
  const baseline = y(0);

  function nearestIndex(clientX, svg) {
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * WIDTH;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.date) - vx) < Math.abs(x(points[best].date) - vx)) best = i;
    });
    return best;
  }

  function handleKeyDown(event) {
    const last = points.length - 1;
    const current = activeIndex ?? last;
    if (event.key === 'ArrowLeft') setActiveIndex(Math.max(0, current - 1));
    else if (event.key === 'ArrowRight') setActiveIndex(Math.min(last, current + 1));
    else if (event.key === 'Escape') setActiveIndex(null);
    else return;
    event.preventDefault();
  }

  const activeX = active ? x(active.date) : 0;
  const tooltipOnLeft = activeX > WIDTH * 0.65;

  return (
    <div className="chart-container">
      <svg
        className="chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Temps de réponse sur les ${points.length} dernières vérifications. Les mêmes données figurent dans le tableau d'historique.`}
        tabIndex={0}
        onPointerMove={(e) => setActiveIndex(nearestIndex(e.clientX, e.currentTarget))}
        onPointerLeave={() => setActiveIndex(null)}
        onFocus={() => setActiveIndex(points.length - 1)}
        onBlur={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
      >
        {/* Bandes des vérifications en échec, sous tout le reste */}
        {points
          .filter((p) => p.status === 'down')
          .map((p) => (
            <rect
              key={`band-${p.id}`}
              x={x(p.date) - bandWidth / 2}
              y={MARGIN.top}
              width={bandWidth}
              height={PLOT_H}
              fill={COLORS.downBand}
            />
          ))}

        {/* Grille horizontale et graduations */}
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? COLORS.axis : COLORS.grid}
              strokeWidth="1"
            />
            <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="chart-tick">
              {t.toLocaleString('fr-FR')} ms
            </text>
          </g>
        ))}

        {/* Repères de temps : début, milieu, fin */}
        {timeTicks.map(({ date, anchor }) => (
          <text key={anchor} x={x(date)} y={HEIGHT - 8} textAnchor={anchor} className="chart-tick">
            {axisTime(date, showDate)}
          </text>
        ))}

        {/* Courbe (un tracé par série de vérifications réussies consécutives) */}
        {segments.map((segment) =>
          segment.length === 1 ? (
            <circle
              key={`seg-${segment[0].id}`}
              cx={x(segment[0].date)}
              cy={y(segment[0].response_ms)}
              r="4"
              fill={COLORS.line}
              stroke={COLORS.surface}
              strokeWidth="2"
            />
          ) : (
            <polyline
              key={`seg-${segment[0].id}`}
              points={segment.map((p) => `${x(p.date)},${y(p.response_ms)}`).join(' ')}
              fill="none"
              stroke={COLORS.line}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ),
        )}

        {/* Marqueurs d'échec posés sur l'axe */}
        {points
          .filter((p) => p.status === 'down')
          .map((p) => (
            <circle
              key={`down-${p.id}`}
              cx={x(p.date)}
              cy={baseline}
              r="4"
              fill={COLORS.down}
              stroke={COLORS.surface}
              strokeWidth="2"
            />
          ))}

        {/* Réticule et point actif */}
        {active && (
          <g pointerEvents="none">
            <line
              x1={activeX}
              x2={activeX}
              y1={MARGIN.top}
              y2={baseline}
              stroke={COLORS.crosshair}
              strokeWidth="1"
            />
            <circle
              cx={activeX}
              cy={active.status === 'up' && active.response_ms != null ? y(active.response_ms) : baseline}
              r="5"
              fill={active.status === 'up' ? COLORS.line : COLORS.down}
              stroke={COLORS.surface}
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {active && (
        <div
          className="chart-tooltip"
          style={
            tooltipOnLeft
              ? { right: `${100 - (activeX / WIDTH) * 100}%`, marginRight: 10 }
              : { left: `${(activeX / WIDTH) * 100}%`, marginLeft: 10 }
          }
        >
          <strong>{active.status === 'up' ? formatMs(active.response_ms) : 'Échec'}</strong>
          <span>{formatDateTime(active.checked_at)}</span>
          <span>
            {active.status === 'up' ? '🟢 En ligne' : '🔴 Hors ligne'}
            {active.status_code ? ` · HTTP ${active.status_code}` : ''}
          </span>
        </div>
      )}

      <div className="chart-legend">
        <span>
          <svg width="18" height="10" aria-hidden="true">
            <line x1="1" x2="17" y1="5" y2="5" stroke={COLORS.line} strokeWidth="2" strokeLinecap="round" />
          </svg>{' '}
          Temps de réponse (vérifications réussies)
        </span>
        {hasDown && (
          <span>
            <svg width="12" height="12" aria-hidden="true">
              <circle cx="6" cy="6" r="4" fill={COLORS.down} />
            </svg>{' '}
            Vérification en échec (zone rouge)
          </span>
        )}
      </div>
    </div>
  );
}
