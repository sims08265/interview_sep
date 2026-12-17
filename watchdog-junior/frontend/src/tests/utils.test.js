import { describe, expect, it } from 'vitest';
import { detectNewOutages, statusesById } from '../utils/alerts';
import { formatDuration, formatPct, parseUtcDate, summarizeLogs } from '../utils/format';

describe('formatDuration', () => {
  it.each([
    [0, '0 s'],
    [45, '45 s'],
    [90, '1 min 30 s'],
    [3600, '1 h'],
    [3660, '1 h 1 min'],
    [3605, '1 h'], // limité aux deux unités les plus significatives
    [90000, '1 j 1 h'],
    [-5, '0 s'],
  ])('formatDuration(%s) = « %s »', (sec, expected) => {
    expect(formatDuration(sec)).toBe(expected);
  });
});

describe('parseUtcDate', () => {
  it('lit une date SQLite comme de l’UTC', () => {
    expect(parseUtcDate('2026-12-17 09:05:36').toISOString()).toBe('2026-12-17T09:05:36.000Z');
  });

  it('renvoie null pour une valeur absente ou invalide', () => {
    expect(parseUtcDate(null)).toBeNull();
    expect(parseUtcDate('pas une date')).toBeNull();
  });
});

describe('formatPct', () => {
  it('utilise la virgule décimale française', () => {
    expect(formatPct(99.5)).toBe('99,5 %');
    expect(formatPct(undefined)).toBe('—');
  });
});

describe('summarizeLogs', () => {
  it('calcule la disponibilité et le temps moyen des vérifications réussies', () => {
    const logs = [
      { status: 'up', response_ms: 100 },
      { status: 'up', response_ms: 300 },
      { status: 'down', response_ms: 5000 }, // ignoré dans la moyenne
      { status: 'up', response_ms: 200 },
    ];
    expect(summarizeLogs(logs)).toEqual({ count: 4, uptimePct: 75, avgResponseMs: 200 });
  });

  it('gère une liste vide', () => {
    expect(summarizeLogs([])).toEqual({ count: 0, uptimePct: null, avgResponseMs: null });
  });
});

describe('detectNewOutages', () => {
  const previous = statusesById([
    { id: 1, status: 'up' },
    { id: 2, status: 'down' },
    { id: 3, status: 'pending' },
  ]);

  it('ne signale que les passages de « en ligne » à « hors ligne »', () => {
    const current = [
      { id: 1, status: 'down' }, // vient de tomber
      { id: 2, status: 'down' }, // déjà en panne
      { id: 3, status: 'down' }, // première vérification en échec
      { id: 4, status: 'down' }, // nouveau site
    ];
    expect(detectNewOutages(previous, current).map((m) => m.id)).toEqual([1]);
  });

  it('ne signale rien au premier chargement', () => {
    expect(detectNewOutages(null, [{ id: 1, status: 'down' }])).toEqual([]);
  });
});
