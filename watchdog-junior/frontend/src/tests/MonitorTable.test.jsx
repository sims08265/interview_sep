import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import MonitorTable from '../components/MonitorTable';

const MONITORS = [
  {
    id: 1,
    name: 'Sepefrei',
    url: 'https://sepefrei.fr',
    interval_sec: 60,
    status: 'up',
    last_log: { id: 10, checked_at: '2026-12-17 09:00:00', status: 'up', status_code: 200, response_ms: 123 },
  },
  {
    id: 2,
    name: 'Plausible',
    url: 'https://plausible.sepefrei.fr',
    interval_sec: 60,
    status: 'down',
    last_log: { id: 11, checked_at: '2026-12-17 09:00:00', status: 'down', status_code: null, response_ms: 5000 },
  },
  { id: 3, name: 'Nouveau', url: 'https://n8n.sepefrei.fr', interval_sec: 30, status: 'pending', last_log: null },
];

// MonitorTable utilise useNavigate : il doit être rendu dans un routeur.
function renderTable(monitors) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<MonitorTable monitors={monitors} />} />
        <Route path="/monitors/:id" element={<p>Page détail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('MonitorTable', () => {
  it('affiche le statut de chaque site en texte', () => {
    renderTable(MONITORS);

    expect(screen.getByText('En ligne')).toBeInTheDocument();
    expect(screen.getByText('Hors ligne')).toBeInTheDocument();
    expect(screen.getByText('En attente')).toBeInTheDocument();
  });

  it("n'affiche le temps de réponse que pour une vérification réussie", () => {
    renderTable(MONITORS);

    expect(screen.getByText('123 ms')).toBeInTheDocument();
    expect(screen.queryByText('5000 ms')).not.toBeInTheDocument();
  });

  it('ouvre la page du site au clic sur une ligne', async () => {
    const user = userEvent.setup();
    renderTable(MONITORS);

    await user.click(screen.getByText('Hors ligne'));

    expect(screen.getByText('Page détail')).toBeInTheDocument();
  });

  it('indique quand aucun site n’est surveillé', () => {
    renderTable([]);

    expect(screen.getByText('Aucun site surveillé')).toBeInTheDocument();
  });
});
