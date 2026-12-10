// Fusión automática de tres vías para el guardado en la nube.
// base = última copia sincronizada de este dispositivo, local = lo que hay ahora en este dispositivo,
// remota = lo que hay en el servidor. Las tres son mapas { tabla: { clave: fila } } (ver mapping.js).
//
// Reglas, de más a menos específica:
// - Si una fila solo cambió en un lado, se queda ese cambio (también un borrado).
// - Si ambos lados hicieron el mismo cambio, se queda.
// - Si una fila la borró un lado y la editó el otro, gana la edición: no se pierde trabajo.
// - Si ambos cambiaron la misma fila, se fusiona campo a campo:
//   - un campo que solo cambió en un lado se queda con ese valor;
//   - si ambos cambiaron el mismo campo a valores distintos, gana la copia local y el valor remoto
//     se devuelve como conflicto, para que quede en la copia de seguridad.
// - El historial (settings.history) se une por entrada: nunca se pierde una entrada.

const MAX_LOG = 300;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Convierte la copia sincronizada (cadenas JSON, como la guarda cloud.js) en objetos. */
export function parseSnap(snap) {
  const out = {};
  Object.keys(snap || {}).forEach(t => {
    out[t] = {};
    Object.keys(snap[t]).forEach(k => {
      out[t][k] = JSON.parse(snap[t][k]);
    });
  });
  return out;
}

/** Filas por tabla -> arrays de filas, la forma que espera buildState. */
export function rowsToTables(R) {
  const T = {};
  Object.keys(R).forEach(t => {
    T[t] = Object.values(R[t]);
  });
  return T;
}

function mergeHistory(local, remote) {
  if (!Array.isArray(local.value) || !Array.isArray(remote.value)) return local;
  const seen = new Map();
  [...remote.value, ...local.value].forEach(e => {
    const key = [e.t, e.k, e.m, e.d].join('|');
    if (!seen.has(key)) seen.set(key, e);
  });
  const value = [...seen.values()].sort((a, b) => (a.t || 0) - (b.t || 0)).slice(-MAX_LOG);
  return { ...local, value };
}

function mergeRow(base, local, remote, table, key, conflicts) {
  if (same(local, remote)) return local;
  if (same(local, base)) return remote; // solo cambió el servidor (o se borró aquí)
  if (same(remote, base)) return local; // solo cambió este dispositivo (o se borró en el servidor)
  if (local === undefined) return remote; // borrado aquí, editado en el servidor: gana la edición
  if (remote === undefined) return local;
  if (table === 'settings' && key === 'history') return mergeHistory(local, remote);

  const out = {};
  const fields = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base || {})]);
  fields.forEach(f => {
    const lv = local[f],
      rv = remote[f],
      bv = base ? base[f] : undefined;
    if (same(lv, rv)) out[f] = lv;
    else if (same(lv, bv)) out[f] = rv;
    else if (same(rv, bv)) out[f] = lv;
    else {
      out[f] = lv;
      conflicts.push({ table, key, field: f, local: lv, remote: rv });
    }
  });
  return out;
}

/** Fusiona base, local y remota. Devuelve { rows, conflicts }; conflicts lista los valores remotos que no se conservaron. */
export function merge3(base, local, remote) {
  const conflicts = [];
  const out = {};
  const tables = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base || {})]);
  tables.forEach(t => {
    const b = (base || {})[t] || {},
      l = local[t] || {},
      r = remote[t] || {};
    out[t] = {};
    new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(b)]).forEach(k => {
      const merged = mergeRow(b[k], l[k], r[k], t, k, conflicts);
      if (merged !== undefined) out[t][k] = merged;
    });
  });
  return { rows: out, conflicts };
}
