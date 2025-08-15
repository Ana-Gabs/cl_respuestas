// respuestas/utils/calificacionNom035.js
// Calcula puntajes NOM-035 a partir de respuestas NOM (0..4 o etiquetas)
// Requiere poblar por cada reactivo su "numero", "dominio" y "categoria" desde la colección nom035_reactivos

const LABEL2VAL = new Map([
  // Frecuencia
  ['Nunca', 0],
  ['Casi Nunca', 1],
  ['Algunas Veces', 2],
  ['Casi Siempre', 3],
  ['Siempre', 4],
  // Afirmación
  ['Totalmente en desacuerdo', 0],
  ['En desacuerdo', 1],
  ['De acuerdo', 3], // Nota: si usas 4 puntos, ajústalo; muchas implementaciones usan 0/1/2/3 o 0/1/3/4
  ['Totalmente de acuerdo', 4],
  // Binario
  ['No', 0],
  ['Sí', 4]
]);

// Ítems con mapeo "Siempre=0 .. Nunca=4" según Tabla 5 (resto se invierte)
const REVERSE_0_AT_SIEMPRE = new Set([
  1, 4, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 55, 56, 57
]);

// Rangos de nivel por Cfinal (Tabla 6.c)
function nivelPorCfinal(cfinal) {
  if (cfinal < 50) return 'Nulo o despreciable';
  if (cfinal < 75) return 'Bajo';
  if (cfinal < 99) return 'Medio';
  if (cfinal < 140) return 'Alto';
  return 'Muy alto';
}

// Normaliza un valor (puede venir numérico o como etiqueta)
function toBaseVal(v) {
  if (typeof v === 'number') return Math.max(0, Math.min(4, v));
  const s = String(v || '').trim();
  return LABEL2VAL.has(s) ? LABEL2VAL.get(s) : 0;
}

// Suma segura
const add = (obj, key, inc) => { obj[key] = (obj[key] || 0) + inc; };

async function calcularNom035(db, cuestionarioId, respuestasNom) {
  // 1) Traer metadatos de los reactivos NOM-035 por id
  const ids = respuestasNom
    .map(r => r.reactivoId)
    .filter(Boolean);

  const reactivos = await db.collection('nom035_reactivos')
    .find({ _id: { $in: ids } })
    .project({ numero: 1, dominio: 1, categoria: 1 })
    .toArray();

  const metaById = new Map(reactivos.map(r => [String(r._id), r]));

  // 2) Recorrer respuestas -> puntaje por ítem con orientación
  let cfinal = 0;
  const dominios = {};
  const categorias = {};

  for (const r of respuestasNom) {
    const meta = metaById.get(String(r.reactivoId));
    if (!meta) continue;

    let v = toBaseVal(r.valor);
    const numero = meta.numero;

    // orientación
    if (REVERSE_0_AT_SIEMPRE.has(numero)) {
      // base: Siempre=0..Nunca=4  (ya mapeado si el label fue "Nunca..Siempre")
      // si te llegó numérico "0..4" asume ya está en ese sentido y NO inviertas.
      // Si deseas forzar inversión cuando venga numérico, descomenta:
      // v = 4 - v;
    } else {
      // resto invierte
      v = 4 - v;
    }

    cfinal += v;
    if (meta.dominio)   add(dominios, meta.dominio, v);
    if (meta.categoria) add(categorias, meta.categoria, v);
  }

  return {
    cfinal,
    nivel: nivelPorCfinal(cfinal),
    dominios,
    categorias
  };
}

module.exports = { calcularNom035 };
