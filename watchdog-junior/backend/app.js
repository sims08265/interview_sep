const express = require('express');
const cors = require('cors');

const monitorsRouter = require('./routes/monitors');
const logsRouter = require('./routes/logs');
const statsRouter = require('./routes/stats');

const app = express();

app.use(cors());
app.use(express.json());

// Routes principales
app.use('/monitors', monitorsRouter);
app.use('/logs', logsRouter);
app.use('/stats', statsRouter);

// Gestionnaire 404 pour routes inconnues
app.use((_req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

module.exports = app;