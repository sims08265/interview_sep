import { useState } from 'react';
import { createMonitor } from '../api/client';

const MIN_INTERVAL_SEC = 10;

/**
 * Formulaire d'ajout d'un site (nom, URL, fréquence de vérification).
 *
 * La validation côté client n'est là que pour le confort : la vraie validation
 * est celle du backend, dont le message d'erreur est affiché tel quel.
 * `noValidate` désactive les bulles natives du navigateur, pour que toutes les
 * erreurs (client et backend) s'affichent au même endroit.
 *
 * @param {{ onCreated?: (monitor: object) => void }} props
 */
export default function AddMonitorForm({ onCreated }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [frequency, setFrequency] = useState('60');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess(null);

    const intervalSec = Number(frequency);
    if (!name.trim() || !url.trim()) {
      setError('Le nom et l’URL sont obligatoires.');
      return;
    }
    if (!Number.isInteger(intervalSec) || intervalSec < MIN_INTERVAL_SEC) {
      setError(`La fréquence doit être un nombre entier d’au moins ${MIN_INTERVAL_SEC} secondes.`);
      return;
    }

    setSubmitting(true); // désactive le bouton : pas de double envoi
    try {
      const created = await createMonitor({
        name: name.trim(),
        url: url.trim(),
        interval_sec: intervalSec,
      });
      setName('');
      setUrl('');
      setFrequency('60');
      setError(null);
      setSuccess(`« ${created.name} » ajouté : première vérification en cours…`);
      onCreated?.(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="add-form card" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="monitor-name">Nom</label>
        <input
          id="monitor-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Site vitrine"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="monitor-url">URL</label>
        <input
          id="monitor-url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://exemple.sepefrei.fr"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="monitor-interval">Fréquence (s)</label>
        <input
          id="monitor-interval"
          type="number"
          min={MIN_INTERVAL_SEC}
          step="1"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
          required
        />
      </div>
      <button type="submit" className="primary" disabled={submitting}>
        {submitting ? 'Ajout…' : 'Ajouter'}
      </button>

      {error && (
        <p className="form-message error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="form-message success" role="status">
          {success}
        </p>
      )}
    </form>
  );
}
