/**
 * Renvoie les sites qui viennent de tomber : « en ligne » au rafraîchissement
 * précédent, « hors ligne » maintenant. Un site déjà en panne au premier
 * chargement, ou passant de « en attente » à « hors ligne », ne déclenche pas
 * d'alerte : il est déjà signalé en rouge dans le tableau.
 *
 * @param {Map<number, string> | null} previousStatuses statut de chaque site (par id) au tour précédent
 * @param {Array<{ id: number, status: string }>} monitors liste actuelle
 */
export function detectNewOutages(previousStatuses, monitors) {
  if (!previousStatuses) return [];
  return monitors.filter((m) => m.status === 'down' && previousStatuses.get(m.id) === 'up');
}

/** Statut de chaque site, indexé par id, à mémoriser pour le tour suivant. */
export function statusesById(monitors) {
  return new Map(monitors.map((m) => [m.id, m.status]));
}
