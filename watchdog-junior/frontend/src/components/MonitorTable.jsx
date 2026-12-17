import { Link, useNavigate } from 'react-router';
import StatusBadge from './StatusBadge';
import { formatDateTime, formatMs } from '../utils/format';

/**
 * Tableau des sites surveillés. Un clic sur une ligne ouvre l'historique du site.
 * Le nom est aussi un vrai lien, pour la navigation au clavier.
 * @param {{ monitors: Array<object> }} props
 */
export default function MonitorTable({ monitors }) {
  const navigate = useNavigate();

  if (monitors.length === 0) {
    return <p className="empty card">Aucun site surveillé</p>;
  }

  const openMonitor = (event, id) => {
    // Un clic sur un lien de la ligne (nom ou URL) est déjà géré par ce lien.
    if (event.target.closest('a')) return;
    navigate(`/monitors/${id}`);
  };

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>URL</th>
            <th>Statut</th>
            <th className="num">Dernier temps de réponse</th>
            <th>Dernière vérification</th>
            <th className="num">Fréquence</th>
          </tr>
        </thead>
        <tbody>
          {monitors.map((m) => (
            <tr key={m.id} className="clickable" onClick={(event) => openMonitor(event, m.id)}>
              <td>
                <Link to={`/monitors/${m.id}`}>{m.name}</Link>
              </td>
              <td className="cell-url">
                <a href={m.url} target="_blank" rel="noreferrer" title={m.url}>
                  {m.url}
                </a>
              </td>
              <td>
                <StatusBadge status={m.status} />
              </td>
              <td className="num">
                {/* Pour un site en panne, la durée mesurée est celle avant l'échec : on ne l'affiche pas. */}
                {m.last_log?.status === 'up' ? formatMs(m.last_log.response_ms) : '—'}
              </td>
              <td>{formatDateTime(m.last_log?.checked_at)}</td>
              <td className="num">{m.interval_sec} s</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
