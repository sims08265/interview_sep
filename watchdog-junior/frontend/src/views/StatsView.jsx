import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { getStats } from '../api/client';
import usePolling from '../hooks/usePolling';
import { formatDuration, formatMs, formatPct } from '../utils/format';

/** Valeur affichable seulement si le site a déjà été vérifié au moins une fois. */
const ifChecked = (stats, text) => (stats.total > 0 ? text : '—');

/**
 * Page /stats : statistiques globales et par site, calculées par le backend
 * (GET /stats) sur tout l'historique.
 */
export default function StatsView() {
  const [stats, setStats] = useState(null); // { global, monitors }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (isStale) => {
    try {
      const result = await getStats();
      if (isStale()) return;
      setStats(result);
      setError(null);
    } catch (err) {
      if (isStale()) return;
      setError(err.message);
    } finally {
      if (!isStale()) setLoading(false);
    }
  }, []);

  usePolling(load);

  if (loading) return <p className="muted">Chargement…</p>;
  if (!stats) return <p className="muted">Statistiques indisponibles : {error}</p>;

  const { global, monitors } = stats;

  return (
    <section>
      <div className="page-header">
        <h1>Statistiques</h1>
        <span className="muted">{global.total} vérifications au total</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Disponibilité globale</span>
          <span className="stat-value">{ifChecked(global, formatPct(global.uptimePct))}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Temps total de panne (estimé)</span>
          <span className="stat-value">{formatDuration(global.downtimeSec)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Interruptions</span>
          <span className="stat-value">{global.interruptions}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Temps de réponse moyen</span>
          <span className="stat-value">{global.avgResponseMs ? formatMs(global.avgResponseMs) : '—'}</span>
        </div>
      </div>

      <h2>Par site</h2>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Site</th>
              <th className="num">Disponibilité</th>
              <th className="num">Panne</th>
              <th className="num">Interruptions</th>
              <th className="num">Temps moyen</th>
              <th className="num">Vérifications</th>
            </tr>
          </thead>
          <tbody>
            {monitors.map((m) => (
              <tr key={m.monitor_id}>
                <td>
                  <Link to={`/monitors/${m.monitor_id}`}>{m.name}</Link>
                </td>
                <td className="num">{ifChecked(m.stats, formatPct(m.stats.uptimePct))}</td>
                <td className="num">{formatDuration(m.stats.downtimeSec)}</td>
                <td className="num">{m.stats.interruptions}</td>
                <td className="num">{m.stats.avgResponseMs ? formatMs(m.stats.avgResponseMs) : '—'}</td>
                <td className="num">{m.stats.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        Temps de panne estimé = vérifications en échec × intervalle de vérification du site.
        Une interruption correspond au passage d’un site de « en ligne » à « hors ligne ».
      </p>
    </section>
  );
}
