// Qué puede hacer cada perfil de la app. Es la única fuente de verdad del lado del cliente: el store y la interfaz
// preguntan aquí en lugar de comparar el modo con cadenas.
//
// La seguridad real está en la base de datos (RLS, grants y dm_read con su PIN). Este módulo solo decide qué
// se muestra y qué se bloquea en la app. Si cambia un permiso aquí, cambia también en schema.sql / migrations/.
//
// Perfiles (ver detectMode en stores/app.js):
//   dev    - administrador: lee y escribe la campaña.
//   dm     - director de juego (panel de escritorio, con PIN): lee la campaña; el combate es local.
//   player - jugador (enlace público): solo lectura.

export const PROFILES = Object.freeze({ DEV: 'dev', DM: 'dm', PLAYER: 'player' });

const CAPABILITIES = Object.freeze({
  dev: Object.freeze({ readCampaign: true, writeCampaign: true, writeCombat: true, manageCatalogs: true }),
  dm: Object.freeze({ readCampaign: true, writeCampaign: false, writeCombat: true, manageCatalogs: false }),
  player: Object.freeze({ readCampaign: true, writeCampaign: false, writeCombat: false, manageCatalogs: false }),
});

/** Perfil de un modo. Un modo desconocido se trata como el más restrictivo (jugador). */
export function profileOf(mode) {
  return Object.hasOwn(CAPABILITIES, mode) ? mode : PROFILES.PLAYER;
}

/** ¿Puede este modo hacer esta acción? `capability` es una de las claves de CAPABILITIES. */
export function can(mode, capability) {
  return CAPABILITIES[profileOf(mode)][capability] === true;
}
