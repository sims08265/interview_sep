import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AddMonitorForm from '../components/AddMonitorForm';
import { createMonitor } from '../api/client';

// Le formulaire est testé sans backend : l'appel réseau est simulé.
vi.mock('../api/client', () => ({ createMonitor: vi.fn() }));

async function fillForm(user, { name, url, interval }) {
  await user.type(screen.getByLabelText('Nom'), name);
  await user.type(screen.getByLabelText('URL'), url);
  const intervalInput = screen.getByLabelText('Fréquence (s)');
  await user.clear(intervalInput);
  await user.type(intervalInput, interval);
}

describe('AddMonitorForm', () => {
  it('envoie les valeurs saisies, prévient le parent et vide le formulaire', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    createMonitor.mockResolvedValue({ id: 7, name: 'Status', url: 'https://status.sepefrei.fr/' });
    render(<AddMonitorForm onCreated={onCreated} />);

    await fillForm(user, { name: 'Status', url: 'https://status.sepefrei.fr', interval: '30' });
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(createMonitor).toHaveBeenCalledWith({
      name: 'Status',
      url: 'https://status.sepefrei.fr',
      interval_sec: 30,
    });
    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('« Status » ajouté');
    expect(screen.getByLabelText('Nom')).toHaveValue('');
    expect(screen.getByLabelText('URL')).toHaveValue('');
  });

  it("affiche le message d'erreur du backend quand l'ajout échoue", async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    createMonitor.mockRejectedValue(new Error('Le champ "url" n\'est pas une URL valide.'));
    render(<AddMonitorForm onCreated={onCreated} />);

    await fillForm(user, { name: 'Mauvais', url: 'pas-une-url', interval: '60' });
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("n'est pas une URL valide");
    expect(onCreated).not.toHaveBeenCalled();
    // Les champs sont conservés pour que l'utilisateur puisse corriger.
    expect(screen.getByLabelText('Nom')).toHaveValue('Mauvais');
  });

  it("refuse une fréquence inférieure à 10 s sans appeler l'API", async () => {
    const user = userEvent.setup();
    render(<AddMonitorForm onCreated={vi.fn()} />);

    await fillForm(user, { name: 'Trop rapide', url: 'https://sepefrei.fr', interval: '5' });
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(screen.getByRole('alert')).toHaveTextContent('au moins 10 secondes');
    expect(createMonitor).not.toHaveBeenCalled();
  });
});
