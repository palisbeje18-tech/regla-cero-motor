export const INK = '#18151c';
export const STROKE = 10;
export const LIMB = 8;
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const colorHex = valor => typeof valor === 'string' && /^#[\da-f]{6}$/i.test(valor);

export function rgba(hex, alpha) {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${alpha})`;
}

export function tono(a, b, t) {
  const f = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const inicio = f(a), final = f(b);
  return '#' + inicio.map((n, i) => Math.round(mix(n, final[i], t)).toString(16).padStart(2, '0')).join('');
}

export function path(c, trazo, relleno, grosor = 0, borde = INK) {
  c.beginPath(); trazo(c);
  if (relleno) { c.fillStyle = relleno; c.fill(); }
  if (grosor) { c.lineWidth = grosor; c.strokeStyle = borde; c.stroke(); }
}

export const elipse = (c, x, y, rx, ry, color, ancho, borde) =>
  path(c, d => d.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), color, ancho, borde);

export const segmentos = (c, puntos, ancho = LIMB, color = INK) => path(c, d => {
  d.moveTo(...puntos[0]);
  for (const p of puntos.slice(1)) d.lineTo(...p);
}, null, ancho, color);

export const poligono = (c, puntos, relleno, grosor = 0) => path(c, d => {
  d.moveTo(...puntos[0]);
  for (const p of puntos.slice(1)) d.lineTo(...p);
  d.closePath();
}, relleno, grosor);

export const curva = (c, a, b, fin, ancho, color = INK) => path(c, d => {
  d.moveTo(...a); d.quadraticCurveTo(...b, ...fin);
}, null, ancho, color);

export const sceneTints = Object.freeze({
  neutral: Object.freeze({ light: '#fff4e8', shadow: '#9b6955', amount: .35 }),
  fire: Object.freeze({ light: '#ffba74', shadow: '#9e4945', amount: .78 }),
  night: Object.freeze({ light: '#b8d1ff', shadow: '#424f91', amount: .88 }),
  lab: Object.freeze({ light: '#d6f3ff', shadow: '#57788c', amount: .78 }),
});

export function resolverTinte(tinte) {
  if (typeof tinte === 'string') {
    return sceneTints[tinte] ?? (colorHex(tinte) ? { light: tinte, shadow: tono('#9b6955', tinte, .45), amount: .7 } : sceneTints.neutral);
  }
  return {
    light: colorHex(tinte?.light) ? tinte.light : sceneTints.neutral.light,
    shadow: colorHex(tinte?.shadow) ? tinte.shadow : sceneTints.neutral.shadow,
    amount: Number.isFinite(tinte?.amount) ? clamp(tinte.amount) : sceneTints.neutral.amount,
  };
}

export function volumen(c, g, tinte, luz, intensidad = .34, piel = false) {
  const { x, y, rx, ry } = g;
  const lado = luz.x > 0 ? -1 : 1;
  const sombra = piel ? tono('#9b6955', tinte.shadow, tinte.amount) : tono('#302936', tinte.shadow, tinte.amount * .65);
  const cx = x + rx * lado * .59, cy = y + ry * .64;
  const sombraGradual = c.createLinearGradient(x - rx * lado * .3, y, cx, cy);
  sombraGradual.addColorStop(0, rgba(sombra, 0));
  sombraGradual.addColorStop(.55, rgba(sombra, intensidad * .46));
  sombraGradual.addColorStop(1, rgba(sombra, intensidad));
  c.save(); c.translate(x, y); c.scale(lado * rx, ry);
  path(c, p => {
    p.moveTo(.93, -.66); p.bezierCurveTo(.72, .43, .23, .92, -.61, .79);
    p.bezierCurveTo(.06, 1.25, 1.23, 1.04, 1.18, .29);
    p.lineTo(1.18, -.69); p.closePath();
  }, rgba(sombra, intensidad * .52));
  c.restore();
  c.fillStyle = sombraGradual; c.fillRect(x - rx, y - ry, 2 * rx, 2 * ry);
  const bx = x - rx * lado * .49, by = y - ry * (.43 + clamp(luz.y) * .20);
  const brillo = c.createRadialGradient(bx, by, 0, bx, by, rx * .89);
  brillo.addColorStop(0, rgba(tinte.light, piel ? .57 : tinte.amount * .34));
  brillo.addColorStop(.46, rgba(tinte.light, .12));
  brillo.addColorStop(1, rgba(tinte.light, 0));
  c.fillStyle = brillo; c.fillRect(x - rx, y - ry, 2 * rx, 2 * ry);
}
