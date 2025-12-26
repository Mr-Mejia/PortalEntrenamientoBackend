const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

let db = null;

const DATABASE_PATH = process.env.DATABASE_PATH || './data/training.db';

function getDatabase() {
  if (!db) {
    db = new sqlite3.Database(DATABASE_PATH, (err) => {
      if (err) {
        console.error('Error conectando a la BD:', err);
      } else {
        console.log('✅ Conectado a SQLite:', DATABASE_PATH);
      }
    });
    db.configure('busyTimeout', 5000);
  }
  return db;
}

function runQuery(query, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.run(query, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(query, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allQuery(query, params = []) {
  return new Promise((resolve, reject) => {
    const db = getDatabase();
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else {
          db = null;
          console.log('Base de datos cerrada');
          resolve();
        }
      });
    }
  });
}

module.exports = {
  getDatabase,
  runQuery,
  getQuery,
  allQuery,
  closeDatabase
};
