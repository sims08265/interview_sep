const app = require('./app');
const { startScheduler, stopScheduler } = require('./jobs/scheduler');

const PORT = Number(process.env.PORT) || 3000;

startScheduler();

const server = app.listen(PORT, () => {
  console.log(`Watchdog backend démarré sur http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`Signal ${signal} reçu, arrêt propre...`);
  stopScheduler();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));