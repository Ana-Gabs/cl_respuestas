require('dotenv').config({ path: '../../gateway/.env' });
const { connectToMongo, getDb } = require('../config/db');

(async () => {
  await connectToMongo();
  const db = getDb();

  const colecciones = ['PreguntasAbiertas', 'RespuestasAbiertas'];

  for (const nombre of colecciones) {
    const existe = await db.listCollections({ name: nombre }).hasNext();
    if (!existe) {
      await db.createCollection(nombre);
      console.log(`✅ Colección creada: ${nombre}`);
    } else {
      console.log(`ℹ️  Ya existe: ${nombre}`);
    }
  }

  process.exit(0);
})();
