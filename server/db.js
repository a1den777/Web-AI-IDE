const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./progress.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS practice_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT,
    questionId TEXT,
    correct INTEGER,
    timeSpent INTEGER,
    usedSyntax TEXT,
    timestamp INTEGER
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT,
    achievement TEXT,
    achievedAt INTEGER
  )`);
});

module.exports = db;
