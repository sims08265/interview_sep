import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getLogs } from '../api/client';
import ResponseTimeChart from '../components/ResponseTimeChart';
import StatusBadge from '../components/StatusBadge';
import usePolling from '../hooks/usePolling';
import { formatDateTime, formatMs, formatPct, summarizeLogs } from '../utils/format';

/**
 * Page /monitors/:id : historique des vérifications d'un site.
 * La `key` repart d'un état vierge si l'id de l'URL change
 * (sinon l'historique d'un autre site resterait affiché le temps du chargement).
 */
export default function MonitorDetailView() {
  const { id } = useParams();
  return <MonitorDetail key={id} id={id} />;
}

function MonitorDetail({ id }) {
  const [data, setData] = useState(null); // { monitor, logs }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (isStale) => {
      try {
        const result = await getLogs(id);
        if (isStale()) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (isStale()) return;
        setError(err);
      } finally {
        if (!isStale()) setLoading(false);
      }
    },
    [id],
  );

  usePolling(load);

  const backLink = (
    <Link to="/" className="back-link">
      ← Retour aux sites
    </Link>
  );

  if (loading) {
    return <p className="muted">Chargement…</p>;
  }

  // Une erreur de rafraîchissement n'efface pas les données déjà affichées :
  // le bandeau du Layout signale déjà un backend injoignable.
  if (!data) {
    const notFound = error?.status === 404 || error?.status === 400;
    return (
      <section>
        {backLink}
        <h1>{notFound ? 'Site introuvable' : 'Historique indisponible'}</h1>
        <p className="muted">{notFound ? `Aucun site ne porte l’identifiant ${id}.` : error?.message}</p>
      </section>
    );
  }

  const { monitor, logs } = data;
  const summary = summarizeLogs(logs);
  const currentStatus = logs[0]?.status ?? 'pending';

  return (
    <section>
      {backLink}
      <div className="page-header">
        <h1>
          {monitor.name} <StatusBadge status={currentStatus} />
        </h1>
        <span className="muted">
          <a href={monitor.url} target="_blank" rel="noreferrer">
            {monitor.url}
          </a>{' '}
          · vérifié toutes les {monitor.interval_sec} s
        </span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Disponibilité</span>
          <span className="stat-value">{formatPct(summary.uptimePct)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Temps de réponse moyen</span>
          <span className="stat-value">{formatMs(summary.avgResponseMs)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Vérifications affichées</span>
          <span className="stat-value">{summary.count}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Dernière vérification</span>
          <span className="stat-value stat-value-small">{formatDateTime(logs[0]?.checked_at)}</span>
        </div>
      </div>
      <p className="table-note">Calculé sur les {summary.count} dernières vérifications (100 au maximum).</p>

      <h2>Temps de réponse</h2>
      <div className="card">
        <ResponseTimeChart logs={logs} intervalSec={monitor.interval_sec} />
      </div>

      <h2>Historique des vérifications</h2>
      {logs.length === 0 ? (
        <p className="empty card">Aucune vérification pour l’instant : la première arrive dans quelques secondes.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Statut</th>
                <th className="num">Code HTTP</th>
                <th className="num">Temps (ms)</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.checked_at)}</td>
                  <td>
                    <StatusBadge status={log.status} />
                  </td>
                  <td className="num">{log.status_code ?? '—'}</td>
                  <td className="num">{log.response_ms ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="table-note">La vérification la plus récente est en haut.</p>
    </section>
  );
}
