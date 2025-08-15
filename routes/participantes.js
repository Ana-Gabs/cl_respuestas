/* const express = require('express');
const router  = express.Router();
const { ObjectId } = require('mongodb');
const { getDb }    = require('../config/db');
const generarCodigo = require('../utils/generarCodigoParticipante');

// ----------------------
// GENERAR
router.post('/generar', async (req, res) => {
  try {
    const { cuestionarioId, cantidad } = req.body;
    if (!cuestionarioId || typeof cantidad !== 'number' || cantidad < 1) {
      return res.status(400).json({ message: 'Faltan campos o cantidad inválida.' });
    }
    const db = getDb();
    const qid = ObjectId.isValid(cuestionarioId) ? new ObjectId(cuestionarioId) : cuestionarioId;

    const docs = Array.from({ length: cantidad }, () => ({
      cuestionarioId: qid,
      codigo: generarCodigo().toUpperCase(),
      creadoEn: new Date()
    }));
    await db.collection('participantes').insertMany(docs);
    res.json({ codigos: docs.map(d => d.codigo) });
  } catch (err) {
    console.error('Error al generar códigos:', err);
    res.status(500).json({ message: 'Error interno al generar códigos.' });
  }
});

// ----------------------
// LOOKUP por código
router.get('/lookup/:codigo', async (req, res) => {
  const start = Date.now();
  try {
    const { codigo } = req.params;
    if (!codigo) return res.status(400).json({ message: 'Código requerido' });

    const db = getDb();
    const code = String(codigo).trim();

    const participante = await db.collection('participantes').findOne({
      codigo: { $regex: `^${code}$`, $options: 'i' }
    });

    if (!participante) {
      return res.status(404).json({ message: 'Código no encontrado' });
    }

    let qid = participante.cuestionarioId;
    if (typeof qid === 'string' && ObjectId.isValid(qid)) qid = new ObjectId(qid);

    const payload = { cuestionarioId: qid, cuestionario: null };

    try {
      const cuest = await db.collection('cuestionarios').findOne({ _id: qid });
      if (cuest) {
        payload.cuestionario = {
          _id: cuest._id,
          nombre: cuest.nombre,
          tipo: cuest.tipo,
          limiteCuestionarios: Number(cuest.limiteCuestionarios || 0)
        };
      }
    } catch (innerErr) {
      console.warn('lookup: no se pudo resolver nombre/tipo del cuestionario:', innerErr?.message);
    }

    return res.json(payload);
  } catch (err) {
    console.error('lookup error:', err);
    return res.status(500).json({ message: 'Error al buscar el código' });
  } finally {
    const ms = Date.now() - start;
    if (ms > 500) console.warn(`lookup lento: ${ms}ms`);
  }
});

// ----------------------
// PRECHECK de cupo
router.post('/precheck', async (req, res) => {
  try {
    const { cuestionarioId } = req.body;
    if (!cuestionarioId) return res.status(400).json({ message: 'cuestionarioId requerido' });

    const db = getDb();
    const qid = ObjectId.isValid(cuestionarioId) ? new ObjectId(cuestionarioId) : cuestionarioId;

    const cuest = await db.collection('cuestionarios').findOne({ _id: qid });
    if (!cuest) return res.status(404).json({ message: 'Cuestionario no encontrado' });

    const limite = Number(cuest.limiteCuestionarios || 0);
    if (limite === 0) return res.json({ allowed: true });

    const conteo = await db.collection('tracking').countDocuments({ cuestionarioId: qid, completado: true });
    if (conteo >= limite) return res.status(409).json({ allowed: false, message: 'Se alcanzó el límite.' });

    res.json({ allowed: true, restantes: limite - conteo });
  } catch (err) {
    console.error('Precheck error:', err);
    res.status(500).json({ message: 'Error en precheck.' });
  }
});

// ----------------------
// COMPLETADO
router.post('/completado', async (req, res) => {
  try {
    const { participanteCodigo, cuestionarioId } = req.body;
    if (!participanteCodigo || !cuestionarioId) {
      return res.status(400).json({ message: 'participanteCodigo y cuestionarioId requeridos' });
    }

    const db = getDb();
    const qid = ObjectId.isValid(cuestionarioId) ? new ObjectId(cuestionarioId) : cuestionarioId;

    const cuest = await db.collection('cuestionarios').findOne({ _id: qid });
    if (!cuest) return res.status(404).json({ message: 'Cuestionario no encontrado' });

    const limite = Number(cuest.limiteCuestionarios || 0);
    if (limite > 0) {
      const conteo = await db.collection('tracking').countDocuments({ cuestionarioId: qid, completado: true });
      if (conteo >= limite) return res.status(409).json({ message: 'Se alcanzó el límite de cuestionarios permitidos.' });
    }

    const participante = await db.collection('participantes')
      .findOne({ codigo: { $regex: `^${String(participanteCodigo).trim()}$`, $options: 'i' } });
    if (!participante) return res.status(404).json({ message: 'Participante no encontrado' });

    await db.collection('tracking').insertOne({
      participanteId: participante._id,
      cuestionarioId: qid,
      completado: true,
      fecha: new Date()
    });

    res.json({ message: 'Tracking guardado.' });
  } catch (err) {
    console.error('Error en /completado:', err);
    res.status(500).json({ message: 'Error interno al guardar tracking.' });
  }
});

module.exports = router;
 */