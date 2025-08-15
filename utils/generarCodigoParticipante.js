// respuestas/utils/generarCodigoParticipante.js
const crypto = require('crypto');

function generarCodigoParticipante() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}
module.exports = generarCodigoParticipante;
