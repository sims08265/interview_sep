import { BrowserRouter, Link, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import HomeView from './views/HomeView';
import MonitorDetailView from './views/MonitorDetailView';
import StatsView from './views/StatsView';

/**
 * Carte des routes, sans logique métier.
 * Toutes les pages sont des enfants de <Layout> : l'en-tête, la navigation,
 * le rafraîchissement et les alertes restent actifs quelle que soit la page.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomeView />} />
          <Route path="/monitors/:id" element={<MonitorDetailView />} />
          <Route path="/stats" element={<StatsView />} />
          <Route
            path="*"
            element={
              <section>
                <h1>Page introuvable</h1>
                <Link to="/">← Retour aux sites</Link>
              </section>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
