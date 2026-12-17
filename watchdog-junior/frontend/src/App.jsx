import { BrowserRouter, Link, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import HomeView from './views/HomeView';
import MonitorDetailView from './views/MonitorDetailView';
import StatsView from './views/StatsView';

/**
 * Carte des routes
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
