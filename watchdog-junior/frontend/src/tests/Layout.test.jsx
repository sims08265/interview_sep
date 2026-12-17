import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Layout from '../components/Layout';
import { getMonitors } from '../api/client';
import { REFRESH_INTERVAL_MS } from '../hooks/usePolling';

vi.mock('../api/client', () => ({ getMonitors: vi.fn() }));

const site = (status) => [{ id: 1, name: 'Sepefrei', url: 'https://sepefrei.fr', interval_sec: 60, status, last_log: null }];

function renderLayout() {
  return render(
    <MemoryRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<p>Accueil</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

// Avance l'horloge simulée jusqu'au rafraîchissement suivant et laisse les promesses se résoudre.
const nextRefresh = () => act(() => vi.advanceTimersByTimeAsync(REFRESH_INTERVAL_MS));

describe('Layout', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("affiche une alerte quand un site passe de « en ligne » à « hors ligne »", async () => {
    getMonitors.mockResolvedValueOnce(site('up')).mockResolvedValue(site('down'));
    renderLayout();
    await act(() => vi.advanceTimersByTimeAsync(0)); // premier chargement

    expect(screen.queryByText(/est indisponible/)).not.toBeInTheDocument();

    await nextRefresh();

    expect(screen.getByText(/Sepefrei est indisponible/)).toBeInTheDocument();
    expect(document.title).toBe('🔴 1 hors ligne · Watchdog');
  });

  it("n'alerte pas pour un site déjà hors ligne au premier chargement", async () => {
    getMonitors.mockResolvedValue(site('down'));
    renderLayout();
    await act(() => vi.advanceTimersByTimeAsync(0));
    await nextRefresh();

    expect(screen.queryByText(/est indisponible/)).not.toBeInTheDocument();
  });

  it('affiche un bandeau quand le backend ne répond pas', async () => {
    getMonitors.mockRejectedValue(new Error('Backend injoignable'));
    renderLayout();
    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(screen.getByRole('alert')).toHaveTextContent('Backend injoignable');
    expect(screen.getByText('Accueil')).toBeInTheDocument();
  });
});
