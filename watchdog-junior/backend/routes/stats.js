const express = require('express');
const db = require('../db');
const { computeStats } = require('../services/stats');

const router = express.Router();

const selectMonitorsStmt = db.prepare(
  'SELECT id, name, url, interval_sec FROM monitors ORDER BY id ASC'
);

const selectLogsByMonitorStmt = db.prepare(`
  SELECT id, monitor_id, checked_at, status, status_code, response_ms
  FROM logs
  WHERE monitor_id = ?
  ORDER BY datetime(checked_at) ASC, id ASC
`);

// GET /stats
router.get('/', (_req, res) => {
  const monitors = selectMonitorsStmt.all();

  const perMonitor = monitors.map((monitor) => {
    const monitorLogs = selectLogsByMonitorStmt.all(monitor.id);
    return {
      monitor_id: monitor.id,
      name: monitor.name,
      url: monitor.url,
      interval_sec: monitor.interval_sec,
      stats: computeStats(monitorLogs, monitor.interval_sec),
    };
  });

  const sum = (key) => perMonitor.reduce((acc, m) => acc + m.stats[key], 0);
  const total = sum('total');
  const upCount = sum('upCount');

  const globalStats = {
    total,
    upCount,
    downCount: sum('downCount'),
    uptimePct: total ? Number(((upCount / total) * 100).toFixed(2)) : 0,
    downtimeSec: sum('downtimeSec'),
    interruptions: sum('interruptions'),
    // Moyenne pondérée par le nombre de vérifications réussies de chaque site
    // (un site vérifié plus souvent pèse davantage, comme dans uptimePct).
    avgResponseMs: upCount
      ? Math.round(
          perMonitor.reduce((acc, m) => acc + m.stats.avgResponseMs * m.stats.upCount, 0) / upCount
        )
      : 0,
  };

  res.json({
    global: globalStats,
    monitors: perMonitor,
  });
});

module.exports = router;