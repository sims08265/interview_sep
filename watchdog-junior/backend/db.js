const Database = require('better-sqlite3');
const path = require('path');

// Permet de surcharger le chemin en variable d'environnement (pratique pour les tests)
const dbPath = process.env.DB_PATH || path.join(__dirname, 'watchdog.db');
const db = new Database(dbPath);

// Active les clés étrangères pour l'intégrité relationnelle entre logs et monitors
db.pragma('foreign_keys = ON');

// Création des tables
db.exec(`
  CREATE TABLE IF NOT EXISTS monitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    interval_sec INTEGER NOT NULL DEFAULT 60
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    monitor_id INTEGER NOT NULL,
    checked_at TEXT NOT NULL DEFAULT (datetime('now')),
    status TEXT NOT NULL CHECK (status IN ('up', 'down')),
    status_code INTEGER,
    response_ms INTEGER,
    FOREIGN KEY (monitor_id) REFERENCES monitors(id) ON DELETE CASCADE
  );
`);

// Seed initial si la table monitors est vide
const defaultMonitors = [
  { name: 'Sepefrei', url: 'https://sepefrei.fr', interval_sec: 60 },
  { name: 'Link Sepefrei', url: 'https://link.sepefrei.fr', interval_sec: 60 },
  { name: 'Étudiant Sepefrei', url: 'https://etudiant.sepefrei.fr', interval_sec: 60 },
  { name: 'Portainer Sepefrei', url: 'https://portainer.sepefrei.fr', interval_sec: 60 },
  { name: 'Plausible Sepefrei', url: 'https://plausible.sepefrei.fr', interval_sec: 60 },
  { name: 'n8n Sepefrei', url: 'https://n8n.sepefrei.fr', interval_sec: 60 },
];

const countRow = db.prepare('SELECT COUNT(*) AS count FROM monitors').get();

if (countRow.count === 0) {
  const insertStmt = db.prepare(
    'INSERT INTO monitors (name, url, interval_sec) VALUES (@name, @url, @interval_sec)'
  );

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      insertStmt.run(item);
    }
  });

  insertMany(defaultMonitors);
}

module.exports = db;