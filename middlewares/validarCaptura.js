// middlewares/validarCaptura.js
const validarCaptura = (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload.cuestionarioId || !Array.isArray(payload.respuestas)) {
      return res.status(400).json({ message: 'El payload debe contener un cuestionarioId y un arreglo de respuestas.' });
    }

    if (payload.respuestas.length !== 1) {
      return res.status(400).json({ message: 'El arreglo de respuestas debe contener exactamente una respuesta.' });
    }

    const respuesta = payload.respuestas[0];

    if (!respuesta.guiaV || !Array.isArray(respuesta.guiaV) || respuesta.guiaV.length === 0) {
      return res.status(400).json({ message: 'Faltan metadatos del participante (guiaV).' });
    }

    const requiredFields = ['V1', 'V2', 'V3'];
    const guiaVIds = respuesta.guiaV.map((item) => item.idPregunta);
    for (const field of requiredFields) {
      if (!guiaVIds.includes(field)) {
        return res.status(400).json({
          message: `Falta el campo ${field} en los metadatos del participante.`,
        });
      }
    }

    const removeAccents = (str) => {
      if (typeof str !== 'string' || str == null) {
        console.log(`Error: Input no es una cadena válida en removeAccents: ${str}`);
        return '';
      }
      const accents = {
        'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u',
        'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U',
        'ñ': 'n', 'Ñ': 'N'
      };
      return str
        .replace(/[áéíóúÁÉÍÓÚñÑ]/g, (match) => accents[match] || match)
        .toLowerCase()
        .trim();
    };

    const validarRespuesta = (respuesta, escala) => {
      if (typeof respuesta.valor === 'undefined' || respuesta.valor == null) {
        console.log(`Error: Valor inválido para idPregunta: ${respuesta.idPregunta}, valor: ${respuesta.valor}`);
        return false;
      }
      if (typeof escala !== 'string' || escala == null) {
        console.log(`Error: Escala inválida para idPregunta: ${respuesta.idPregunta}, escala: ${escala}`);
        return false;
      }

      const valor = String(respuesta.valor);

      if (escala.startsWith('Orden ')) {
        const match = escala.match(/^Orden (\d+)-(\d+)$/);
        if (match) {
          const start = parseInt(match[1], 10);
          const end = parseInt(match[2], 10);
          const valoresPermitidos = Array.from({ length: end - start + 1 }, (_, i) => String(start + i));
          const isValid = valoresPermitidos.includes(valor);
          if (!isValid) {
            console.log(`Validación fallida para idPregunta: ${respuesta.idPregunta}`);
            console.log(`Valor proporcionado: "${valor}"`);
            console.log(`Valores permitidos: ${valoresPermitidos.join(', ')}`);
            console.log(`Escala original: "${escala}"`);
          }
          return isValid;
        } else {
          console.log(`Error: Formato de escala inválido para idPregunta: ${respuesta.idPregunta}, escala: ${escala}`);
          return false;
        }
      }

      if (escala === 'Sí/No' || escala === 'Si/No') {
        const normalizedValor = removeAccents(valor);
        const isValid = ['Sí', 'Si', 'No'].includes(valor) || normalizedValor === 'si' || normalizedValor === 'no';
        if (!isValid) {
          console.log(`Validación fallida para idPregunta: ${respuesta.idPregunta}`);
          console.log(`Valor proporcionado: "${valor}" (normalizado: "${normalizedValor}")`);
          console.log(`Valores permitidos: ["si", "no"]`);
          console.log(`Escala original: "${escala}"`);
        }
        return isValid;
      }

      const valoresPermitidos = escala.split(',').map((v) => {
        const valor = v.includes('=') ? v.split('=')[0] : v;
        return removeAccents(valor);
      });

      const normalizedValor = removeAccents(valor);
      const isValid = valoresPermitidos.includes(normalizedValor);
      if (!isValid) {
        console.log(`Validación fallida para idPregunta: ${respuesta.idPregunta}`);
        console.log(`Valor proporcionado: "${valor}" (normalizado: "${normalizedValor}")`);
        console.log(`Valores permitidos: ${valoresPermitidos.join(', ')}`);
        console.log(`Escala original: "${escala}"`);
      }
      return isValid;
    };

    for (const item of respuesta.guiaV) {
      if (!item.idPregunta || !item.escala || !('valor' in item)) {
        return res.status(400).json({
          message: `Falta idPregunta, escala o valor en un reactivo de guiaV.`,
        });
      }
      if (!validarRespuesta(item, item.escala)) {
        return res.status(400).json({
          message: `Valor inválido "${item.valor}" para la pregunta ${item.idPregunta} en guiaV.`,
        });
      }
    }

    for (const seccion of ['guiaI', 'guiaII', 'guiaIII']) {
      for (const item of respuesta[seccion] || []) {
        if (!item.idPregunta || !item.escala || !('valor' in item)) {
          return res.status(400).json({
            message: `Falta idPregunta, escala o valor en un reactivo de ${seccion}.`,
          });
        }
        if (!validarRespuesta(item, item.escala)) {
          return res.status(400).json({
            message: `Valor inválido "${item.valor}" para la pregunta ${item.idPregunta} en ${seccion}.`,
          });
        }
      }
    }

    for (const seccion of ['seccionI', 'seccionII', 'seccionIII']) {
      for (const item of respuesta.climaLaboral?.[seccion] || []) {
        if (!item.idPregunta || !item.escala || !('valor' in item)) {
          return res.status(400).json({
            message: `Falta idPregunta, escala o valor en un reactivo de climaLaboral.${seccion}.`,
          });
        }
        if (!validarRespuesta(item, item.escala)) {
          return res.status(400).json({
            message: `Valor inválido "${item.valor}" para la pregunta ${item.idPregunta} en climaLaboral.${seccion}.`,
          });
        }
      }
    }

    next();
  } catch (err) {
    console.error('Error en validarCaptura:', err);
    return res.status(400).json({ message: err.message });
  }
};

module.exports = validarCaptura;