import { useEffect } from 'react';

/** Fréquence de rafraîchissement des données (bonus « temps réel », par polling). */
export const REFRESH_INTERVAL_MS = 10_000;

/**
 * Exécute `task` immédiatement, puis toutes les `delayMs` millisecondes,
 * et arrête l'intervalle quand le composant est démonté.
 *
 * `task` reçoit une fonction `isStale()`, qui renvoie true si le composant a été
 * démonté ou si `task` a changé entre-temps (par exemple, un autre id dans
 * l'URL). Cela permet d'ignorer une réponse arrivée trop tard.
 *
 * `task` doit être stable (useCallback), sinon l'intervalle serait recréé à chaque rendu.
 */
export default function usePolling(task, delayMs = REFRESH_INTERVAL_MS) {
  useEffect(() => {
    let stale = false;
    const isStale = () => stale;
    const run = () => {
      task(isStale);
    };

    run();
    const timerId = setInterval(run, delayMs);

    // Nettoyage : pas d'intervalles en double ni de mise à jour après démontage.
    return () => {
      stale = true;
      clearInterval(timerId);
    };
  }, [task, delayMs]);
}
