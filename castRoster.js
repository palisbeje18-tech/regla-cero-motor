const actor = (id, nombre, papel, detalles) => Object.freeze({
  id, nombre, papel, scale: 1, piel: '#fde2cc', ...detalles,
});

export const castRoster = Object.freeze({
  teo: actor('teo', 'Teo', 'Protagonista joven', {
    pelo: 'mechon', colorPelo: '#222634', cara: 'versatil',
    costume: 'casual_shirt', expression: 'skeptical', fase: .3,
  }),
  bruno: actor('bruno', 'Bruno', 'Veterano', {
    pelo: 'patillas', colorPelo: '#81808a', bigote: '#77727b', cara: 'veterano',
    costume: 'casual_shirt', expression: 'smug_half', fase: .9,
  }),
  ines: actor('ines', 'Inés', 'Protagonista', {
    pelo: 'mono_lateral', colorPelo: '#4e2c28', brilloPelo: '#bc7656', cara: 'gestual',
    costume: 'plaid_rancher', expression: 'happy_arc', fase: 1.6,
  }),
  marco: actor('marco', 'Marco', 'Rival', {
    pelo: 'engominado', colorPelo: '#25212c', cara: 'rival',
    costume: 'suit_tie', expression: 'smug_half', fase: 2.1,
  }),
  leo: actor('leo', 'Leo', 'Aprendiz', {
    pelo: 'aprendiz', colorPelo: '#673d35', cara: 'infantil', scale: .65,
    costume: 'casual_shirt', expression: 'shocked', fase: .56,
  }),
  extra: actor('extra', 'Extra', 'Ciudadanía y multitudes', {
    pelo: 'corto', colorPelo: '#423139', cara: 'neutra',
    costume: 'worker_uniform', expression: 'skeptical', fase: 1.17,
  }),
});

const pelosExtra = new Set(['corto', 'rapado', 'mechon', 'mono_lateral', 'engominado', 'patillas', 'aprendiz']);
const esHex = valor => typeof valor === 'string' && /^#[\da-f]{6}$/i.test(valor);

export function resolverActor(id, variacion = {}) {
  if (!Object.hasOwn(castRoster, id)) throw new RangeError(`Actor desconocido: ${id}`);
  const base = castRoster[id];
  if (id !== 'extra') return base;
  return {
    ...base,
    piel: esHex(variacion.piel) ? variacion.piel : base.piel,
    colorPelo: esHex(variacion.colorPelo) ? variacion.colorPelo : base.colorPelo,
    pelo: pelosExtra.has(variacion.pelo) ? variacion.pelo : base.pelo,
    fase: Number.isFinite(variacion.fase) ? variacion.fase : base.fase,
  };
}
