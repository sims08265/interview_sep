const express = require('express');
const db = require('../db');

const router = express.Router();

const selectMonitorByIdStmt = db.prepare(
  'SELECT id, name, url, interval_sec FROM monitors WHERE id = ?'
);

const selectRecentLogsStmt = db.prepare(`
  SELECT id, monitor_id, checked_at, status, status_code, response_ms
  FROM logs
  WHERE monitor_id = ?
  ORDER BY datetime(checked_at) DESC, id DESC
  LIMIT 100
`);

// GET /logs/:id
router.get('/:id', (req, res) => {
  const monitorId = Number(req.params.id);

  if (!Number.isInteger(monitorId) || monitorId <= 0) {
    return res.status(400).json({ error: 'Identifiant de moniteur invalide.' });
  }

  const monitor = selectMonitorByIdStmt.get(monitorId);
  if (!monitor) {
    return res.status(404).json({ error: 'Moniteur introuvable.' });
  }

  const logs = selectRecentLogsStmt.all(monitorId);
  return res.json({
    monitor,
    logs,
  });
});

module.exports = router;