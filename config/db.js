// back-clima-laboral/respuestas/config/db.js
require('dotenv').config({ path: '../../gateway/.env' }); // 🔹 asegúrate de tener MONGO_URI/DB_NAME
const { MongoClient } = require('mongodb');

let client;
let db;

/** Conecta una sola vez y reutiliza la instancia. */
async function connectDB() {
  if (db) return db;

  const uri    = process.env.MONGO_URI || 'mongodb://localhost:27017';
  const dbName = process.env.DB_NAME   || 'clima-laboral';

  client = new MongoClient(uri, { ignoreUndefined: true });
  await client.connect();
  db = client.db(dbName);
  console.log(`[respuestas] Conectado a MongoDB -> ${uri} / ${dbName}`);
  return db;
}

/** Obtiene el handler de DB. Lanza error si aún no se conectó. */
function getDb() {
  if (!db) throw new Error('No conectado a la base de datos');
  return db;
}

module.exports = { connectDB, getDb };
