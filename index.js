// respuestas/index.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { connectDB } = require('./config/db');


const app = express();
app.use(cors());
app.use(express.json());

// Routers
const participantesRouter = require('./routes/participantes');
const respuestasRouter    = require('./routes/respuestas');

// Health
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'respuestas' }));

// Montajes para trabajar con gateway que apunta a .../api
//app.use('/api/participantes', participantesRouter);
app.use('/api/respuestas',    respuestasRouter);

// Compatibilidad sin /api (por si algo del front quedó así)
//app.use('/participantes', participantesRouter);
app.use('/respuestas',    respuestasRouter);

const PORT = process.env.PORT_RESPUESTAS || 3010;

// ¡Conéctate a Mongo antes de escuchar!
connectDB()
  .then(() => app.listen(PORT, () => {
    console.log(`Microservicio respuestas escuchando en puerto ${PORT}`);
  }))
  .catch(err => {
    console.error('[respuestas] No se pudo conectar a Mongo:', err);
    process.exit(1);
  });
