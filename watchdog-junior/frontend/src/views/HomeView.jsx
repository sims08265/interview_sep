import { useOutletContext } from 'react-router';
import AddMonitorForm from '../components/AddMonitorForm';
import MonitorTable from '../components/MonitorTable';

/**
 * Page d'accueil (/) : sans état propre, elle assemble les composants
 * avec les données fournies par le Layout.
 */
export default function HomeView() {
  const { monitors, refresh } = useOutletContext();
  const upCount = monitors?.filter((m) => m.status === 'up').length ?? 0;

  return (
    <section>
      <div className="page-header">
        <h1>Sites surveillés</h1>
        {monitors && monitors.length > 0 && (
          <span className="counter">
            {upCount} / {monitors.length} en ligne
          </span>
        )}
      </div>

      {monitors ? <MonitorTable monitors={monitors} /> : <p className="muted">Chargement…</p>}

      <h2>Ajouter un site</h2>
      <AddMonitorForm onCreated={refresh} />
    </section>
  );
}
