import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { getMonitors } from '../api/client';
import usePolling from '../hooks/usePolling';
import { detectNewOutages, statusesById } from '../utils/alerts';
import { playAlertSound, unlockSound } from '../utils/sound';

/**
 * Coque de l'application : en-tête, navigation, bandeaux, et page courante.
 *
 * C'est le Layout qui récupère la liste des sites (toutes les 10 s) et la transmet
 * aux pages via <Outlet context>. Les pages la lisent avec useOutletContext()
 * au lieu de refaire chacune le même appel. Comme il reste affiché sur toutes les
 * pages, c'est aussi lui qui détecte les pannes et affiche les alertes.
 */
export default function Layout() {
  // null tant que le premier chargement n'a pas abouti (≠ liste vide).
  const [monitors, setMonitors] = useState(null);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [alerts, setAlerts] = useState([]); // [{ id, name, detectedAt }]
  const [soundOn, setSoundOn] = useState(false);

  // Valeurs lues dans refresh() sans la recréer (sinon le polling redémarrerait).
  const previousRef = useRef(null); // Map<id, statut> du rafraîchissement précédent
  const soundOnRef = useRef(false);

  const refresh = useCallback(async (isStale = () => false) => {
    try {
      const data = await getMonitors();
      if (isStale()) return;

      const outages = detectNewOutages(previousRef.current, data);
      previousRef.current = statusesById(data);
      if (outages.length > 0) {
        const detectedAt = new Date();
        setAlerts((current) => [
          // Une seule alerte par site : la plus récente remplace l'ancienne.
          ...current.filter((a) => !outages.some((o) => o.id === a.id)),
          ...outages.map((o) => ({ id: o.id, name: o.name, detectedAt })),
        ]);
        if (soundOnRef.current) playAlertSound();
      }

      setMonitors(data);
      setError(null);
      setUpdatedAt(new Date());
    } catch (err) {
      if (isStale()) return;
      setError(err.message);
    }
  }, []);

  usePolling(refresh);

  // Le titre de l'onglet signale les pannes, même quand l'onglet est en arrière-plan.
  const downCount = monitors?.filter((m) => m.status === 'down').length ?? 0;
  useEffect(() => {
    document.title = downCount > 0 ? `🔴 ${downCount} hors ligne · Watchdog` : 'Watchdog';
  }, [downCount]);

  const dismissAlert = (id) => setAlerts((current) => current.filter((a) => a.id !== id));

  const toggleSound = () => {
    const next = !soundOn;
    if (next) unlockSound(); // le clic de l'utilisateur autorise le son
    soundOnRef.current = next;
    setSoundOn(next);
  };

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
        <div className="header-tools">
          {updatedAt && (
            <span className="updated-at">Mis à jour à {updatedAt.toLocaleTimeString('fr-FR')}</span>
          )}
          <button type="button" className="sound-toggle" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? '🔔 Son activé' : '🔕 Son désactivé'}
          </button>
        </div>
      </header>

      <main className="content">
        {error && (
          <div className="banner banner-error" role="alert">
            ⚠️ {error}. Nouvel essai automatique toutes les 10 s.
          </div>
        )}

        {alerts.map((alert) => (
          <div key={alert.id} className="banner banner-alert" role="alert">
            <span>
              ⚠️ {alert.name} est indisponible (détecté à{' '}
              {alert.detectedAt.toLocaleTimeString('fr-FR')})
            </span>
            <Link to={`/monitors/${alert.id}`}>Voir l’historique</Link>
            <button
              type="button"
              className="banner-close"
              aria-label={`Fermer l’alerte pour ${alert.name}`}
              onClick={() => dismissAlert(alert.id)}
            >
              ✕
            </button>
          </div>
        ))}

        {/* () => refresh() : on n'expose pas le paramètre isStale aux pages. */}
        <Outlet context={{ monitors, error, refresh: () => refresh() }} />
      </main>
    </div>
  );
}
