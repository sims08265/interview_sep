const { computeStats } = require('../services/stats');

describe('computeStats', () => {
  test('renvoie uniquement des zéros pour une liste vide', () => {
    expect(computeStats([], 60)).toEqual({
      total: 0,
      upCount: 0,
      downCount: 0,
      uptimePct: 0,
      avgResponseMs: 0,
      downtimeSec: 0,
      interruptions: 0,
    });
  });

  test('donne 100 % de disponibilité et 0 interruption avec uniquement des up', () => {
    const logs = [
      { id: 1, checked_at: '2026-12-17 10:00:00', status: 'up', status_code: 200, response_ms: 120 },
      { id: 2, checked_at: '2026-12-17 10:01:00', status: 'up', status_code: 200, response_ms: 180 },
      { id: 3, checked_at: '2026-12-17 10:02:00', status: 'up', status_code: 200, response_ms: 150 },
    ];

    const stats = computeStats(logs, 60);

    expect(stats.total).toBe(3);
    expect(stats.upCount).toBe(3);
    expect(stats.downCount).toBe(0);
    expect(stats.uptimePct).toBe(100);
    expect(stats.interruptions).toBe(0);
    expect(stats.downtimeSec).toBe(0);
    expect(stats.avgResponseMs).toBe(150);
  });

  test('calcule 2 interruptions et downtimeSec = 3 * intervalle sur up, down, down, up, down', () => {
    const logs = [
      { id: 1, checked_at: '2026-12-17 10:00:00', status: 'up', status_code: 200, response_ms: 100 },
      { id: 2, checked_at: '2026-12-17 10:01:00', status: 'down', status_code: null, response_ms: 5000 },
      { id: 3, checked_at: '2026-12-17 10:02:00', status: 'down', status_code: null, response_ms: 5000 },
      { id: 4, checked_at: '2026-12-17 10:03:00', status: 'up', status_code: 200, response_ms: 200 },
      { id: 5, checked_at: '2026-12-17 10:04:00', status: 'down', status_code: null, response_ms: 5000 },
    ];

    const intervalSec = 30;
    const stats = computeStats(logs, intervalSec);

    expect(stats.total).toBe(5);
    expect(stats.upCount).toBe(2);
    expect(stats.downCount).toBe(3);
    expect(stats.interruptions).toBe(2);
    expect(stats.downtimeSec).toBe(3 * intervalSec);
  });

  test('calcule avgResponseMs uniquement sur les vérifications up', () => {
    const logs = [
      { id: 1, checked_at: '2026-12-17 10:00:00', status: 'up', status_code: 200, response_ms: 100 },
      { id: 2, checked_at: '2026-12-17 10:01:00', status: 'down', status_code: null, response_ms: 5000 },
      { id: 3, checked_at: '2026-12-17 10:02:00', status: 'up', status_code: 200, response_ms: 300 },
      { id: 4, checked_at: '2026-12-17 10:03:00', status: 'down', status_code: 503, response_ms: 4000 },
    ];

    const stats = computeStats(logs, 60);

    // Moyenne de 100 et 300 = 200 (les 5000 et 4000 des logs "down" sont exclus)
    expect(stats.avgResponseMs).toBe(200);
  });
});