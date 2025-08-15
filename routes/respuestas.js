// respuestas/routes/respuestas.js
const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/db');
const validarCaptura = require('../middlewares/validarCaptura');

function desglosarPayload(payload) {
  if (!payload.cuestionarioId || !Array.isArray(payload.respuestas)) {
    throw new Error('El payload debe contener un cuestionarioId y un arreglo de respuestas.');
  }

  if (payload.respuestas.length !== 1) {
    throw new Error('El arreglo de respuestas debe contener exactamente una respuesta.');
  }

  const respuesta = payload.respuestas[0];

  return {
    id: payload.cuestionarioId, // Usar cuestionarioId como id
    respuesta: {
      guiaI: respuesta.guiaI || [],
      guiaII: respuesta.guiaII || [],
      guiaIII: respuesta.guiaIII || [],
      climaLaboral: {
        seccionI: respuesta.climaLaboral?.seccionI || [],
        seccionII: respuesta.climaLaboral?.seccionII || [],
        seccionIII: respuesta.climaLaboral?.seccionIII || [],
      },
      guiaV: respuesta.guiaV || [],
    },
  };
}

router.post('/capturar', validarCaptura, async (req, res) => {
  try {
    const db = getDb();
    const { id, respuesta } = desglosarPayload(req.body);

    // Validar cuestionario
    const qid = ObjectId.isValid(id) ? new ObjectId(id) : id;
    const cuest = await db.collection('cuestionarios').findOne({ _id: qid });
    if (!cuest) {
      return res.status(404).json({ message: 'Cuestionario no encontrado.' });
    }

    // Buscar documento existente con el id (cuestionarioId)
    const existingDoc = await db.collection('answers').findOne({ id });

    // Generar id único para la respuesta (e.g., CUEST001_001)
    let responseId;
    if (existingDoc) {
      const responseCount = existingDoc.respuestas.length + 1;
      responseId = `${id}_${responseCount.toString().padStart(3, '0')}`;
    } else {
      responseId = `${id}_001`;
    }

    // Crear el objeto de respuesta
    const respuestaDoc = {
      id: responseId,
      guiaI: respuesta.guiaI.map((item) => ({
        idPregunta: item.idPregunta,
        pregunta: item.pregunta,
        valor: item.valor, // Mantener null si viene como null
        escala: item.escala,
        dimension: item.dimension,
      })),
      guiaII: respuesta.guiaII.map((item) => ({
        idPregunta: item.idPregunta,
        pregunta: item.pregunta,
        valor: item.valor,
        escala: item.escala,
        dimension: item.dimension,
      })),
      guiaIII: respuesta.guiaIII.map((item) => ({
        idPregunta: item.idPregunta,
        pregunta: item.pregunta,
        valor: item.valor,
        escala: item.escala,
        dimension: item.dimension,
      })),
      climaLaboral: {
        seccionI: respuesta.climaLaboral.seccionI.map((item) => ({
          idPregunta: item.idPregunta,
          pregunta: item.pregunta,
          valor: item.valor,
          escala: item.escala,
          dimension: item.dimension,
        })),
        seccionII: respuesta.climaLaboral.seccionII.map((item) => ({
          idPregunta: item.idPregunta,
          pregunta: item.pregunta,
          valor: item.valor,
          escala: item.escala,
          dimension: item.dimension,
        })),
        seccionIII: respuesta.climaLaboral.seccionIII.map((item) => ({
          idPregunta: item.idPregunta,
          pregunta: item.pregunta,
          valor: item.valor,
          escala: item.escala,
          dimension: item.dimension,
        })),
      },
      guiaV: respuesta.guiaV.map((item) => ({
        idPregunta: item.idPregunta,
        pregunta: item.pregunta,
        valor: item.valor,
        escala: item.escala,
        dimension: item.dimension,
      })),
    };

    // Actualizar o insertar el documento
    const result = await db.collection('answers').updateOne(
      { id },
      {
        $setOnInsert: { _id: new ObjectId() },
        $push: { respuestas: respuestaDoc },
      },
      { upsert: true }
    );

    const answerId = result.upsertedId || (await db.collection('answers').findOne({ id }))._id;

    return res.status(201).json({
      message: 'Respuesta capturada correctamente.',
      answerId: answerId.toString(),
    });
  } catch (err) {
    console.error('Error en POST /respuestas/capturar:', err);
    return res.status(500).json({ message: 'Error interno al capturar respuestas.' });
  }
});

module.exports = router;