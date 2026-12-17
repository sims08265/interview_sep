import { useCallback, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { getMonitors } from '../api/client';
import usePolling from '../hooks/usePolling';

/**
 * Coque de l'application : en-tête, navigation, bandeau d'erreur, et page courante.
 *
 * C'est le Layout qui récupère la liste des sites (toutes les 10 s) et la transmet
 * aux pages via <Outlet context>. Les pages la lisent avec useOutletContext()
 * au lieu de refaire chacune le même appel.
 */
export default function Layout() {
  // null tant que le premier chargement n'a pas abouti (≠ liste vide).
  const [monitors, setMonitors] = useState(null);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);

  const refresh = useCallback(async (isStale = () => false) => {
    try {
      const data = await getMonitors();
      if (isStale()) return;
      setMonitors(data);
      setError(null);
      setUpdatedAt(new Date());
    } catch (err) {
      if (isStale()) return;
      setError(err.message);
    }
  }, []);

  usePolling(refresh);

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-logo" aria-hidden="true">🐶</span>
          <div>
            <strong className="brand-name">Watchdog</strong>
            <span className="brand-tagline">Supervision des sites SEPEFREI</span>
          </div>
        </div>
        <nav className="nav" aria-label="Navigation principale">
          <NavLink to="/" end>Sites</NavLink>
          <NavLink to="/stats">Statistiques</NavLink>
        </nav>
        {updatedAt && (
          <span className="updated-at">
            Mis à jour à {updatedAt.toLocaleTimeString('fr-FR')}
          </span>
        )}
      </header>

      <main className="content">
        {error && (
          <div className="banner banner-error" role="alert">
            ⚠️ {error}. Nouvel essai automatique toutes les 10 s.
          </div>
        )}

        {/* () => refresh() : on n'expose pas le paramètre isStale aux pages. */}
        <Outlet context={{ monitors, refresh: () => refresh() }} />
      </main>
    </div>
  );
}
