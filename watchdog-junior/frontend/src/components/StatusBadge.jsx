const STATUSES = {
  up: { icon: '🟢', label: 'En ligne' },
  down: { icon: '🔴', label: 'Hors ligne' },
  pending: { icon: '⏳', label: 'En attente' },
};

/**
 * Pastille de statut. Le texte accompagne toujours l'emoji :
 * la couleur seule ne suffit pas (daltonisme, lecteurs d'écran).
 * @param {{ status: 'up' | 'down' | 'pending' }} props
 */
export default function StatusBadge({ status }) {
  const key = status in STATUSES ? status : 'pending';
  const { icon, label } = STATUSES[key];

  return (
    <span className={`badge badge-${key}`}>
      <span aria-hidden="true">{icon}</span> {label}
    </span>
  );
}
