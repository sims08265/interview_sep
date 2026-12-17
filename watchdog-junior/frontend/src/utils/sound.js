/**
 * Petit signal sonore généré avec la Web Audio API (pas de fichier audio à servir).
 *
 * Les navigateurs bloquent le son tant que l'utilisateur n'a pas interagi avec la
 * page : unlockSound() doit donc être appelée depuis un clic (bouton « son »).
 */
let audioContext = null;

function getContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ??= new AudioContextClass();
  return audioContext;
}

/** À appeler dans un gestionnaire de clic : autorise les sons suivants. */
export function unlockSound() {
  getContext()?.resume().catch(() => {});
}

/** Deux bips courts. Sans effet si le son n'est pas disponible ou pas encore autorisé. */
export function playAlertSound() {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  [0, 0.25].forEach((offset) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.2, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now + offset);
    oscillator.stop(now + offset + 0.22);
  });
}
