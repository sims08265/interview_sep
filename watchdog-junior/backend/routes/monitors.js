const express = require('express');
const db = require('../db');
const { scheduleMonitor } = require('../jobs/scheduler');

const router = express.Router();

const selectMonitorsWithLatestLogStmt = db.prepare(`
  SELECT
    m.id,
    m.name,
    m.url,
    m.interval_sec,
    l.id AS log_id,
    l.checked_at AS last_checked_at,
    l.status AS last_status,
    l.status_code AS last_status_code,
    l.response_ms AS last_response_ms
  FROM monitors m
  LEFT JOIN logs l
    ON l.id = (
      SELECT id
      FROM logs
      WHERE monitor_id = m.id
      ORDER BY datetime(checked_at) DESC, id DESC
      LIMIT 1
    )
  ORDER BY m.id ASC
`);

const insertMonitorStmt = db.prepare(
  'INSERT INTO monitors (name, url, interval_sec) VALUES (@name, @url, @interval_sec)'
);

const selectMonitorByIdStmt = db.prepare(
  'SELECT id, name, url, interval_sec FROM monitors WHERE id = ?'
);

// GET /monitors
router.get('/', (_req, res) => {
  const rows = selectMonitorsWithLatestLogStmt.all();

  const monitors = rows.map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    interval_sec: row.interval_sec,
    status: row.last_status || 'pending',
    last_log: row.log_id
      ? {
          id: row.log_id,
          checked_at: row.last_checked_at,
          status: row.last_status,
          status_code: row.last_status_code,
          response_ms: row.last_response_ms,
        }
      : null,
  }));

  res.json(monitors);
});

// POST /monitors
router.post('/', (req, res) => {
  const { name, url, interval_sec } = req.body || {};

  if (typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Le champ "name" est requis et doit être non vide.' });
  }

  if (typeof url !== 'string' || url.trim().length === 0) {
    return res.status(400).json({ error: 'Le champ "url" est requis.' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url.trim());
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'L\'URL doit utiliser le protocole http ou https.' });
    }
  } catch (_err) {
    return res.status(400).json({ error: 'Le champ "url" n\'est pas une URL valide.' });
  }

  const parsedInterval =
    interval_sec === undefined || interval_sec === null || interval_sec === ''
      ? 60
      : Number(interval_sec);

  if (!Number.isInteger(parsedInterval) || parsedInterval < 10) {
    return res.status(400).json({
      error: 'Le champ "interval_sec" doit être un entier supérieur ou égal à 10.',
    });
  }

  const result = insertMonitorStmt.run({
    name: name.trim(),
    url: parsedUrl.toString(),
    interval_sec: parsedInterval,
  });

  const createdMonitor = selectMonitorByIdStmt.get(result.lastInsertRowid);
  scheduleMonitor(createdMonitor);

  return res.status(201).json({
    ...createdMonitor,
    status: 'pending',
    last_log: null,
  });
});

module.exports = router;