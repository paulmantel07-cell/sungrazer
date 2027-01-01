'use strict';
/* Shop-Inhalte: Kometen, Schweife und Sterne, dazu die Bilder der Gadgets. Alles rein optisch, nichts davon macht stärker.
   Baut auf index.html auf (COMETS, TRAILS, drawBody, drawTrail, pal ...). */

/* ---------- Kometen ---------- */
COMETS.push(
  ['Zwillingssterne', 'twins', '#ffe27a', '#8ff0ff', [() => acct.fr, 1, 'Selten: Lade einen Freund ein, der 20 Runden spielt']],
  ['Papierflieger', 'plane', '#ffffff', '#b9cfe0', buy('c17', 300)],
  ['Ufo', 'ufo', '#9fb4c8', '#7dff9b', buy('c18', 500)],
  ['Fußball', 'ball5', '#ffffff', '#22252e', buy('c19', 500)],
  ['Melonenstück', 'melon', '#ff5d6c', '#3fbf63', buy('c20', 600)],
  ['Gespenst', 'ghost', '#f4f1ff', '#3b2a5c', buy('c21', 700)],
  ['Pizzastück', 'pizza', '#ffcf5a', '#d9412e', buy('c22', 800)],
  ['Dartpfeil', 'dart', '#e8edf2', '#e5383b', buy('c23', 900)],
  ['Burger', 'burger', '#e59a45', '#6fc24a', buy('c24', 1000)],
  ['Pinguin', 'penguin', '#232a3d', '#ffffff', buy('c25', 1200)],
  ['Roboter', 'robot', '#aebccb', '#ffb92e', buy('c26', 1400)],
  ['Fliegendes Auge', 'eye', '#ffffff', '#2fa7c9', buy('c27', 1600)],
  ['Einhorn', 'unicorn', '#fff4fb', '#ff9fd2', buy('c28', 2200)],
  ['Drache', 'dragon', '#5fce6b', '#ffdf6b', buy('c29', 3000)],
  ['Duellklinge', 'sword', '#dfe8f2', '#c98a2c', [() => acct.duels.filter(d => !d.m && d.b > d.s).length, 3, '3 Duelle gewinnen']],
  ['Sanduhr', 'glass', '#ffd76b', '#b4601a', [() => acct.runs, 7, 'An 7 Tagen den Tageslauf fliegen']]
);
const px = (c, col, pts) => { c.fillStyle = col; c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); };
const oval = (c, col, x, y, a, b, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
// Ursprung in der Mitte, Flugrichtung nach rechts. up() dreht so, dass oben in Flugrichtung zeigt.
const up = c => c.rotate(Math.PI / 2);
const BODIES = {
  twins(c, a, b, r, t) {
    const q = t * 5; c.strokeStyle = '#ffffff55'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 6.5, 0, TAU); c.stroke();
    for (const [s, col] of [[0, a], [Math.PI, b]]) { const x = Math.cos(q + s) * 6.5, y = Math.sin(q + s) * 6.5; c.fillStyle = col; starPath(c, x, y, 7, 0.5, 5, q); c.fill(); c.fillStyle = '#fff'; dot(c, x, y, 2); }
  },
  plane(c, a, b) { px(c, a, [[14, 0], [-10, -9], [-6, -1]]); px(c, b, [[14, 0], [-6, -1], [-7, 5]]); px(c, a, [[14, 0], [-7, 5], [-9, 9], [-5, 2]]); },
  ufo(c, a, b, r, t) {
    up(c); oval(c, '#c9f4ff', 0, -3, 6.5, 7); oval(c, a, 0, 2, 13, 5); oval(c, '#6b8096', 0, 4, 9, 2.6);
    for (let i = -2; i <= 2; i++) { c.fillStyle = (Math.floor(t * 6) + i) % 2 ? b : '#ffe46b'; dot(c, i * 4.6, 1.6, 1.4); }
  },
  ball5(c, a, b, r, t) {
    c.rotate(t * 4); c.fillStyle = a; dot(c, 0, 0, r + 0.5); c.fillStyle = b; starPath(c, 0, 0, 4.4, 0.81, 5, 0); c.fill();
    c.strokeStyle = b; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; c.beginPath(); c.moveTo(Math.cos(q) * 4, Math.sin(q) * 4); c.lineTo(Math.cos(q) * 8, Math.sin(q) * 8); c.stroke(); dot(c, Math.cos(q) * 9, Math.sin(q) * 9, 2); }
  },
  melon(c, a, b) { up(c); c.translate(0, -5); c.fillStyle = b; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI); c.fill(); c.fillStyle = '#eaffd8'; c.beginPath(); c.arc(0, 0, 11, 0, Math.PI); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(0, 0, 9.6, 0, Math.PI); c.fill(); for (const p of [[-5, 3], [0, 5.5], [5, 3], [0, 1.5]]) oval(c, '#3a1420', p[0], p[1], 0.9, 1.5); },
  ghost(c, a, b, r, t) {
    up(c); c.fillStyle = a; c.beginPath(); c.arc(0, -1, 9.5, Math.PI, 0); c.lineTo(9.5, 9);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(9.5 - i * 4.75 - 2.4, 9 + (i % 2 ? -3 : 3) * Math.cos(t * 7), 9.5 - (i + 1) * 4.75, 9); c.fill();
    oval(c, b, -3.5, -2, 1.8, 2.6); oval(c, b, 3.5, -2, 1.8, 2.6); oval(c, b, 0, 3.4, 1.6, 2);
  },
  pizza(c, a, b) { px(c, '#c9803a', [[-10, -9.5], [-7, -10], [-7, 10], [-10, 9.500]]); px(c, a, [[14, 0], [-7.5, -9.5], [-7.5, 9.5]]); c.fillStyle = b; dot(c, -3, -4, 2.3); dot(c, -3.5, 3.6, 2.3); dot(c, 3.5, 0, 2.2); c.fillStyle = '#4f9e45'; c.fillRect(0, 2.4, 2.6, 1.3); c.fillRect(-6, -0.6, 2.6, 1.3); },
  dart(c, a, b) { px(c, b, [[-13, -7], [-6, -6], [-2, 0], [-6, 6], [-13, 7], [-9, 0]]); c.fillStyle = '#39424f'; c.fillRect(-6, -2.2, 13, 4.4); c.fillStyle = '#c9a04a'; for (let i = 0; i < 3; i++) c.fillRect(-1 + i * 3, -2.2, 1.3, 4.4); px(c, a, [[7, -1.4], [15, 0], [7, 1.4]]); },
  burger(c, a, b) {
    up(c); c.fillStyle = a; c.beginPath(); c.arc(0, -2, 10.5, Math.PI, 0); c.fill(); c.fillStyle = b; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-11.5 + i * 2.9, i % 2 ? 1.6 : -0.6); c.lineTo(11, -2.4); c.lineTo(-11, -2.4); c.fill();
    c.fillStyle = '#6b3420'; c.fillRect(-10.5, 0.6, 21, 4); px(c, '#ffd23e', [[-8, 0.4], [6, 0.4], [0, 4]]); c.fillStyle = a; c.beginPath(); c.moveTo(-10.5, 5); c.lineTo(10.5, 5); c.quadraticCurveTo(10, 10, 6, 10); c.lineTo(-6, 10); c.quadraticCurveTo(-10, 10, -10.5, 5); c.fill();
    c.fillStyle = '#fff3d0'; for (const p of [[-5, -6], [0, -9], [5, -6], [1, -5]]) dot(c, p[0], p[1], 0.9);
  },
  penguin(c, a, b, r, t) { up(c); const f = Math.sin(t * 12) * 2; oval(c, a, -9, 1 + f * 0.3, 2.6, 7, 0.4 + f * 0.1); oval(c, a, 9, 1 + f * 0.3, 2.6, 7, -0.4 - f * 0.1); oval(c, a, 0, 0, 8.6, 11.5); oval(c, b, 0, 3, 6, 8); oval(c, b, -2.8, -4.5, 2.8, 3); oval(c, b, 2.8, -4.5, 2.8, 3); c.fillStyle = '#111'; dot(c, -2.3, -4.6, 1.2); dot(c, 2.3, -4.6, 1.2); px(c, '#ffa32c', [[-2.6, -2], [2.6, -2], [0, 1.6]]); },
  robot(c, a, b, r, t) { up(c); c.fillStyle = '#6d7f92'; c.fillRect(-1, -14, 2, 5); c.fillStyle = Math.sin(t * 8) > 0 ? '#ff5d5d' : '#7a2a2a'; dot(c, 0, -14, 2.2); c.fillStyle = a; c.fillRect(-9.5, -9, 19, 17); c.fillStyle = '#5b6b7d'; c.fillRect(-12, -4, 2.6, 7); c.fillRect(9.4, -4, 2.600, 7); c.fillStyle = '#1d2633'; c.fillRect(-7, -6, 14, 7); c.fillStyle = b; c.fillRect(-5, -4.5, 3.4, 3.6); c.fillRect(1.6, -4.5, 3.4, 3.6); c.fillStyle = '#1d2633'; c.fillRect(-5, 3.4, 10, 2.400); c.fillStyle = a; for (let i = -1; i < 2; i++) c.fillRect(i * 3 - 0.4, 3.4, 0.9, 2.4); },
  eye(c, a, b, r, t) { c.fillStyle = a; dot(c, 0, 0, r + 1.5); c.strokeStyle = '#e0626288'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const q = 2 + i * 0.6; c.beginPath(); c.moveTo(Math.cos(q) * 11, Math.sin(q) * 11); c.lineTo(Math.cos(q + 0.15) * 6, Math.sin(q + 0.15) * 6); c.stroke(); } c.fillStyle = b; dot(c, 4, 0, 6); c.fillStyle = '#10212b'; dot(c, 5, 0, 3.2); c.fillStyle = '#fff'; dot(c, 6, -2, 1.5); if (t % 3 < 0.12) { c.fillStyle = '#e8b9a0'; dot(c, 0, 0, r + 1.8); } },
  unicorn(c, a, b) { px(c, '#ffd23e', [[7, -6], [17, -11], [10, -2]]); oval(c, b, -5, -6, 6, 4.5, -0.5); oval(c, '#a884ff', -8, 0, 5.5, 4); oval(c, '#7fe3ff', -7, 5, 4.5, 3.4); oval(c, a, 0, 0, 8.6, 8); oval(c, a, 7, 3, 6, 4.6, 0.25); px(c, a, [[-2, -7], [2, -13], [5, -6]]); c.fillStyle = '#3a1420'; dot(c, 4, -1.600, 1.5); dot(c, 11, 3, 0.9); oval(c, '#ffb3cf', 3, 3.600, 1.9, 1.3); },
  dragon(c, a, b, r, t) { const f = Math.sin(t * 11) * 3; for (const m of [-1, 1]) px(c, '#3d9a55', [[2, m * 3], [-3, m * (14 + f)], [-7, m * (9 + f)], [-11, m * (11 + f)], [-7, m * 3]]); oval(c, a, 0, 0, 10, 6.4); oval(c, a, 9, 0, 6, 5); for (let i = 0; i < 4; i++) px(c, b, [[-9 + i * 4, -1.700], [-7.2 + i * 4, 0], [-9 + i * 4, 1.7]]); px(c, b, [[7, -4], [3, -10], [10, -5]]); px(c, b, [[7, 4], [3, 10], [10, 5]]); c.fillStyle = '#111'; dot(c, 11, -2.600, 1.2); dot(c, 11, 2.6, 1.2); },
  sword(c, a, b, r, t) { px(c, a, [[16, 0], [11, -2.6], [-4, -2.6], [-4, 2.6], [11, 2.6]]); px(c, '#ffffff', [[15, 0], [11, -1.4], [-4, -1.4], [-4, 0]]); c.fillStyle = b; c.fillRect(-6.5, -7, 3, 14); c.fillRect(-12, -1.6, 6, 3.2); c.fillStyle = '#ff5d6c'; dot(c, -13, 0, 2.4); },
  glass(c, a, b, r, t) { up(c); c.fillStyle = '#d7f3ff88'; px(c, '#d7f3ffaa', [[-7, -9], [7, -9], [1, 0], [7, 9], [-7, 9], [-1, 0]]); const k = t * 0.25 % 1; px(c, a, [[-6 * (1 - k), -8 + k * 7], [6 * (1 - k), -8 + k * 7], [0, 0]]); px(c, a, [[-6, 9], [6, 9], [6 - k * 3, 9 - k * 5], [-6 + k * 3, 9 - k * 5]]); c.fillStyle = b; c.fillRect(-9, -12, 18, 3); c.fillRect(-9, 9, 18, 3); }
};

/* ---------- Schweife aus dem Shop: Nummern -1, -2, ... ---------- */
const SHOPTRAILS = [
  ['Herzklopfen', 'hearts', ['#ff5470', '#ffb0c4'], 300], ['Rauchzeichen', 'smoke', ['#d8d2e0', '#a79fb5'], 300], ['Schneegestöber', 'snow', ['#ffffff', '#bfe9ff'], 400],
  ['Pfotenspur', 'paws', ['#ffb35c', '#ffe0b8'], 500], ['Melodie', 'notes', ['#7fe3ff', '#ffb0e0', '#ffe46b'], 500], ['Münzregen', 'coins', ['#ffd23e', '#e59a1f'], 600],
  ['Pastellbogen', 'rainbow', ['#ffc4d6', '#ffe0b8', '#fff6c4', '#cdf5d0', '#c4e6ff', '#dccbff'], 700], ['Feuerstoß', 'fire', ['#d92b1f', '#ff7a1f', '#ffd23e'], 800], ['Neonröhre', 'ribbon', ['#39ff9c', '#ffffff'], 800],
  ['Matrix', 'matrix', ['#4dff7c', '#c9ffd6'], 900], ['Galaxie', 'stars', ['#c48bff', '#7fd0ff', '#ffffff', '#ff9fd2'], 1000], ['Goldband', 'ribbon', ['#ffb400', '#fff3b0'], 1500]
];
const trailOpen = k => k < 0 ? k >= -SHOPTRAILS.length && owned('t' + -k) : k <= look.days;
const MOTIFS = {
  hearts(c, q, n, h, sz, k, t, col) { if (n % 2) return; const z = (3 + h * 3) * sz; c.globalAlpha = 0.3 + k; c.fillStyle = col[(n >> 1) % 2]; c.beginPath(); c.moveTo(q[0], q[1] + z); c.bezierCurveTo(q[0] - z * 1.9, q[1] - z * 0.3, q[0] - z * 0.9, q[1] - z * 1.5, q[0], q[1] - z * 0.5); c.bezierCurveTo(q[0] + z * 0.9, q[1] - z * 1.5, q[0] + z * 1.900, q[1] - z * 0.3, q[0], q[1] + z); c.fill(); },
  smoke(c, q, n, h, sz, k, t, col) { c.globalAlpha = 0.1 + k * 0.3; c.fillStyle = col[n % 2]; dot(c, q[0], q[1], (1 - k) * 9 + 5 + h * 3); },
  snow(c, q, n, h, sz, k, t, col) { if (n % 2) return; c.globalAlpha = Math.min(1, 0.3 + k); c.strokeStyle = col[(n >> 1) % 2]; c.lineWidth = 1.5; const z = (3.5 + h * 3.5) * sz; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + h * 6 + t; c.beginPath(); c.moveTo(q[0] - Math.cos(a) * z, q[1] - Math.sin(a) * z); c.lineTo(q[0] + Math.cos(a) * z, q[1] + Math.sin(a) * z); c.stroke(); } },
  paws(c, q, n, h, sz, k, t, col) { if (n % 4) return; const z = 3.6 * sz; c.globalAlpha = Math.min(1, 0.3 + k); c.fillStyle = col[(n >> 2) % 2]; c.beginPath(); c.ellipse(q[0], q[1] + z * 0.4, z * 1.1, z * 0.85, 0, 0, TAU); c.fill(); for (let i = -1; i < 2; i++) dot(c, q[0] + i * z * 0.95, q[1] - z * (i ? 0.7 : 1.1), z * 0.42); },
  notes(c, q, n, h, sz, k, t, col) { if (n % 3) return; const z = 3.400 * sz; c.globalAlpha = Math.min(1, 0.3 + k); c.fillStyle = c.strokeStyle = col[(n / 3 | 0) % 3]; c.lineWidth = 1.6; c.beginPath(); c.ellipse(q[0], q[1], z, z * 0.72, -0.3, 0, TAU); c.fill(); c.beginPath(); c.moveTo(q[0] + z * 0.9, q[1]); c.lineTo(q[0] + z * 0.9, q[1] - z * 3); c.lineTo(q[0] + z * 2.1, q[1] - z * 2.2); c.stroke(); },
  coins(c, q, n, h, sz, k, t, col) { if (n % 2) return; const z = (3.5 + h * 2) * sz, w = Math.abs(Math.cos(t * 5 + n)); c.globalAlpha = Math.min(1, 0.35 + k); c.fillStyle = col[1]; c.beginPath(); c.ellipse(q[0], q[1], z * (0.25 + w * 0.75), z, 0, 0, TAU); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.ellipse(q[0], q[1], z * (0.12 + w * 0.6), z * 0.72, 0, 0, TAU); c.fill(); },
  fire(c, q, n, h, sz, k, t, col) { const j = Math.sin(t * 20 + n) * 1.5; c.globalAlpha = 0.25 + k * 0.5; c.fillStyle = col[k > 0.72 ? 2 : k > 0.36 ? 1 : 0]; dot(c, q[0] + j, q[1] - j, PR * (0.25 + k * 0.75) * (0.7 + h * 0.5)); },
  matrix(c, q, n, h, sz, k, t, col) { if (n % 2) return; c.globalAlpha = Math.min(1, 0.2 + k); c.fillStyle = col[n % 6 ? 0 : 1]; c.font = `700 ${Math.round(6 + 7 * sz)}px monospace`; c.textAlign = 'center'; c.fillText(hash(n + Math.floor(t * 5)) > 0.5 ? '1' : '0', q[0], q[1] + 4); }
};

/* ---------- Sterne in der Mitte ---------- */
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
// sechs Stufen wie bei PALS: Der Farbton wandert mit dem Tempo, damit man die Eskalation weiter sieht
const ramp = (h, dh, s = 92) => Array.from({ length: 6 }, (_, i) => { const q = h + dh * i; return [hsl(q + 12, s, 82), hsl(q, s, 60), hsl(q - 12, s * 0.9, 45), hsl(q - 8, 45, 8.5)]; });
// [Name, Form, Farbstufen, Schriftfarbe, Bedingung, Scheibe hinter der Schrift]
const SUNS = [
  ['Glutstern', 'blob', null, '#3a0d10', [() => 1, 1, 'Dein erster Stern']],
  ['Smaragdstern', 'blob', ramp(95, 16), '#06281a', buy('s1', 400)],
  ['Blauer Riese', 'blob', ramp(190, 13), '#07163a', buy('s2', 400)],
  ['Rosa Zwerg', 'blob', ramp(335, -13), '#3a0726', buy('s3', 500)],
  ['Pixelsonne', 'pixel', null, '#3a0d10', buy('s4', 800)],
  ['Blutorange', 'citrus', ramp(28, -5), '#4a1503', buy('s5', 800), '#ffd9a0'],
  ['Kristallherz', 'facet', ramp(178, 12, 80), '#062a38', buy('s6', 1000)],
  ['Riesenkeks', 'cookie', ramp(34, -4, 62), '#fff1dc', buy('s7', 1000), '#6b3a1c'],
  ['Wassermelone', 'melon', ramp(350, 4, 85), '#ffffff', buy('s8', 1100), '#c22c45'],
  ['Lavastern', 'crack', ramp(18, -5), '#fff1dc', buy('s9', 1300), '#2a0f12'],
  ['Kürbisgesicht', 'pumpkin', ramp(27, -4), '#3a1503', buy('s10', 1500)],
  ['Discosonne', 'disco', ramp(285, 22, 75), '#1b0b33', buy('s11', 1800), '#f3eaff'],
  ['Dartscheibe', 'board', ramp(130, -22, 65), '#ffffff', buy('s12', 2000), '#14100f'],
  ['Wachsames Auge', 'eye', ramp(165, 18, 75), '#ffffff', buy('s13', 2500)],
  ['Schwarzes Loch', 'hole', ramp(265, 14), '#ffffff', buy('s14', 4000)],
  ['Sonnenblume', 'flower', ramp(46, -5), '#ffe9a8', byStars(45), '#4a2510']
];
const sunOpen = i => SUNS[i][4][0]() >= SUNS[i][4][1];
function sunPal(sk, lv, i) {
  const P = sk && SUNS[sk] && SUNS[sk][2]; if (!P) return pal(lv, i);
  const a = clamp(Math.floor(lv), 0, 5), b = Math.min(5, a + 1), t = clamp(lv - a, 0, 1); return P[a][i].map((v, k) => Math.round(lerp(v, P[b][i][k], t)));
}
const priceOf = id => { const n = +id.slice(1), x = id[0] === 'c' ? COMETS[n] && COMETS[n][4][3] : id[0] === 't' ? SHOPTRAILS[n - 1] && SHOPTRAILS[n - 1][3] : id[0] === 's' ? SUNS[n] && SUNS[n][4][3] : 0; return x || 0; };

const SUNART = {
  facet(c, r, t, K) { const n = 11; for (let i = 0; i < n; i++) for (const [q0, q1, sh] of [[0, 0.56, 0], [0.56, 1, 1]]) { const a = i / n * TAU + t * 0.1, b = (i + 1) / n * TAU + t * 0.1, h = hash(i * 3 + sh * 7); c.fillStyle = rgb(mix(K[h > 0.5 ? 0 : 1], K[2], h * 0.7)); c.beginPath(); c.moveTo(Math.cos(a) * r * q0, Math.sin(a) * r * q0); c.lineTo(Math.cos(a) * r * q1 * 1.03, Math.sin(a) * r * q1 * 1.03); c.lineTo(Math.cos(b) * r * q1 * 1.03, Math.sin(b) * r * q1 * 1.03); c.lineTo(Math.cos(b) * r * q0, Math.sin(b) * r * q0); c.fill(); } c.fillStyle = rgb(K[0]); starPath(c, 0, 0, r * 0.6, 0.95, 11, t * 0.1); c.fill(); },
  citrus(c, r, t, K) { c.fillStyle = '#fff0cf'; dot(c, 0, 0, r * 0.9); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.15; c.fillStyle = rgb(K[1]); c.beginPath(); c.moveTo(Math.cos(a + 0.35) * r * 0.1, Math.sin(a + 0.35) * r * 0.1); c.arc(0, 0, r * 0.83, a + 0.05, a + 0.65); c.fill(); } },
  cookie(c, r, t, K) { for (let i = 0; i < 15; i++) { const a = hash(i) * TAU + t * 0.05, d = r * (0.66 + hash(i * 3) * 0.24); c.fillStyle = '#4a2510'; dot(c, Math.cos(a) * d, Math.sin(a) * d, r * (0.06 + hash(i * 7) * 0.06)); } },
  melon(c, r, t, K) { c.fillStyle = '#2f8f4d'; dot(c, 0, 0, r * 1.05); c.fillStyle = '#1f6b38'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(0, 0, r * 1.05, a, a + 0.16); c.arc(0, 0, r * 0.88, a + 0.1, a, true); c.fill(); } c.fillStyle = '#eaffd8'; dot(c, 0, 0, r * 0.88); c.fillStyle = rgb(K[1]); dot(c, 0, 0, r * 0.82); c.fillStyle = '#3a1420'; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + t * 0.1; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.022, r * 0.045, a + Math.PI / 2, 0, TAU); c.fill(); } },
  crack(c, r, t, K) { c.fillStyle = '#3a1a1c'; dot(c, 0, 0, r * 0.96); c.strokeStyle = rgb(K[1]); c.lineJoin = 'round'; for (let i = 0; i < 9; i++) { c.lineWidth = r * (0.035 + 0.02 * Math.sin(t * 3 + i)); c.beginPath(); let a = i / 9 * TAU, d = r; c.moveTo(Math.cos(a) * d, Math.sin(a) * d); for (let j = 0; j < 4; j++) { a += (hash(i * 5 + j) - 0.5) * 0.7; d -= r * 0.14; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.stroke(); } },
  pumpkin(c, r, t, K) { c.strokeStyle = rgb(K[2]); c.lineWidth = r * 0.05; for (const k of [0.25, 0.62]) { c.beginPath(); c.ellipse(0, 0, r * k, r * 0.97, 0, 0, TAU); c.stroke(); } c.fillStyle = '#5a1d04'; for (const m of [-1, 1]) px(c, '#5a1d04', [[m * r * 0.58, -r * 0.34], [m * r * 0.2, -r * 0.42], [m * r * 0.42, -r * 0.72]]); c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo((i / 4 - 1) * r * 0.6, r * (0.56 + (i % 2 ? 0.12 : 0) + (1 - Math.abs(i / 4 - 1)) * 0.08)); for (let i = 8; i >= 0; i--) c.lineTo((i / 4 - 1) * r * 0.6, r * (0.66 + (1 - Math.abs(i / 4 - 1)) * 0.2)); c.fill(); },
  disco(c, r, t, K) { const n = 9, z = r * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const h = hash(i * 13 + j * 7 + Math.floor(t * 2 + hash(i + j) * 5)); c.fillStyle = rgb(h > 0.85 ? [255, 255, 255] : mix(K[0], K[2], h)); c.fillRect(-r + i * z + 1, -r + j * z + 1, z - 2, z - 2); } },
  board(c, r, t, K) { c.fillStyle = '#14100f'; dot(c, 0, 0, r * 1.05); for (let i = 0; i < 20; i++) { const a = (i - 0.5) / 20 * TAU, b = a + TAU / 20; for (const [q0, q1, x, y] of [[0.3, 0.9, '#f0e2c0', '#1b1715'], [0.9, 1, '#d1343c', '#2f9a55'], [0.62, 0.7, '#d1343c', '#2f9a55']]) { c.fillStyle = i % 2 ? x : y; c.beginPath(); c.arc(0, 0, r * q1 * 0.97, a, b); c.arc(0, 0, r * q0 * 0.97, b, a, true); c.fill(); } } },
  eye(c, r, t, K, at) { c.fillStyle = '#fdf6ee'; dot(c, 0, 0, r); c.strokeStyle = '#d8505066'; c.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a + 0.1) * r * 0.78, Math.sin(a + 0.1) * r * 0.78); c.stroke(); } const q = at == null ? t * 0.8 : at, x = Math.cos(q) * r * 0.1, y = Math.sin(q) * r * 0.1; c.fillStyle = rgb(K[2]); dot(c, x, y, r * 0.84); c.fillStyle = rgb(K[1]); dot(c, x, y, r * 0.78); c.fillStyle = '#0c1216'; dot(c, x, y, r * 0.66); c.fillStyle = '#ffffffcc'; dot(c, x - r * 0.3, y - r * 0.42, r * 0.09); },
  hole(c, r, t, K) { c.fillStyle = '#07040d'; dot(c, 0, 0, r * 0.98); c.lineWidth = r * 0.07; for (let i = 0; i < 3; i++) { c.strokeStyle = rgb(K[i % 2], 0.9 - i * 0.25); c.beginPath(); c.arc(0, 0, r * (0.95 - i * 0.09), t * (2 - i * 0.5) + i, t * (2 - i * 0.5) + i + 4.400 - i); c.stroke(); } },
  flower(c, r, t, K) { c.fillStyle = rgb(K[2]); dot(c, 0, 0, r * 0.9); for (let l = 0; l < 2; l++) for (let i = 0; i < 16; i++) { const a = (i + l * 0.5) / 16 * TAU + t * 0.06; c.save(); c.rotate(a); c.fillStyle = rgb(K[l ? 0 : 1]); c.beginPath(); c.ellipse(r * 0.78, 0, r * 0.24, r * 0.13, 0, 0, TAU); c.fill(); c.restore(); } }
};
function drawSun(c, sk, sr, t, lvf, at) {
  const K = [0, 1, 2].map(i => sunPal(sk, lvf, i)), form = (SUNS[sk] || SUNS[0])[1];
  if (form === 'pixel') { // Kanten bleiben innerhalb der echten Oberfläche
    const n = 15, z = sr * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + 0.5) * z - sr, y = (j + 0.5) * z - sr, d = Math.hypot(x, y) / sr; if (d > 1.01) continue; c.fillStyle = rgb(mix(K[d > 0.82 ? 2 : d > 0.5 ? 1 : 0], K[1], 0.35 + 0.3 * hash(i * 3 + j * 11 + Math.floor(t * 3)))); c.fillRect(x - z / 2, y - z / 2, z + 0.6, z + 0.6); } return;
  }
  c.fillStyle = rgb(K[2]); blob(c, sr + 1, t, 2.4); c.fill();
  if (form !== 'hole') { const gr = c.createRadialGradient(-sr * 0.3, -sr * 0.35, sr * 0.1, 0, 0, sr); gr.addColorStop(0, rgb(K[0])); gr.addColorStop(0.75, rgb(K[1])); gr.addColorStop(1, rgb(K[2])); c.fillStyle = gr; blob(c, sr - 5, t + 2, 1.8); c.fill(); }
  if (SUNART[form]) { c.save(); blob(c, sr + 1, t, 2.4); c.clip(); SUNART[form](c, sr, t, K, at); c.restore(); }
}
function plate(c, sk, s) { const col = SUNS[sk][5]; if (col) { c.globalAlpha = 0.92; c.fillStyle = col; dot(c, 0, 0, s * 0.64); c.globalAlpha = 1; } }

/* ---------- Gadgets ---------- */
function glyph(c, k, r) { // Symbol, Radius r
  c.save(); c.scale(r / 10, r / 10); c.lineCap = 'butt'; c.lineJoin = 'round';
  if (k === 'mag') { c.strokeStyle = '#ff5d6c'; c.lineWidth = 4.600; c.beginPath(); c.moveTo(-5, -6); c.lineTo(-5, 1); c.arc(0, 1, 5, Math.PI, 0, true); c.lineTo(5, -6); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-7.3, -7.5, 4.6, 3.400); c.fillRect(2.7, -7.5, 4.6, 3.4); }
  else if (k === 'x2') { c.fillStyle = '#ffb92e'; c.font = '900 12px Rubik,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('x2', 0, 0.8); }
  else if (k === 'shield') { c.fillStyle = '#62d9ff'; c.beginPath(); c.moveTo(0, -8); c.lineTo(7, -5); c.quadraticCurveTo(7, 4, 0, 8.5); c.quadraticCurveTo(-7, 4, -7, -5); c.fill(); c.fillStyle = '#ffffff88'; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 8.5); c.quadraticCurveTo(-7, 4, -7, -5); c.fill(); }
  else if (k === 'gold') { c.fillStyle = '#fff1c9'; starPath(c, 0, 0, 9, 0.35, 4, 0); c.fill(); c.fillStyle = '#ffd23e'; starPath(c, 0, 0, 5, 0.35, 4, Math.PI / 4); c.fill(); }
  else { c.fillStyle = '#b58bff'; px(c, '#b58bff', [[-5, -7], [5, -7], [0.8, 0], [5, 7], [-5, 7], [-0.8, 0]]); c.fillStyle = '#fff'; c.fillRect(-6.5, -8.5, 13, 2); c.fillRect(-6.5, 6.5, 13, 2); }
  c.restore();
}
function drawCapsule(c, x, y, k, t) {
  const col = gadget(k).col, p = 1 + Math.sin(t * 6) * 0.07;
  c.save(); c.translate(x, y); c.globalAlpha = 0.25; c.fillStyle = col; dot(c, 0, 0, 25 * p); c.globalAlpha = 1;
  c.fillStyle = '#170c24'; dot(c, 0, 0, 17 * p); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 17 * p, 0, TAU); c.stroke(); glyph(c, k, 11); c.restore();
}
function drawAura(c, x, y, S) {
  if (S.mag > 0) { c.strokeStyle = '#ff5d6c'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const q = 1 - (S.t * 1.6 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.5; c.beginPath(); c.arc(x, y, 16 + q * 60, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
  if (S.shield || S.inv > 0) { c.globalAlpha = S.shield ? 0.9 : Math.sin(S.t * 30) > 0 ? 0.7 : 0.15; c.strokeStyle = '#62d9ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 19, 0, TAU); c.stroke(); c.globalAlpha *= 0.18; c.fillStyle = '#62d9ff'; dot(c, x, y, 19); c.globalAlpha = 1; }
}
function drawFxHud(c) { // laufende Gadgets mit Restzeit, links unter der Anzeige
  const d = cv.width / W, list = GADGETS.filter(k => k.time ? g.fx[k.id] > 0 : g.shield); let y = 112 * d;
  for (const k of list) {
    const x = 36 * d, r = 18 * d; c.setTransform(1, 0, 0, 1, x, y); c.fillStyle = '#170c24cc'; dot(c, 0, 0, r); c.strokeStyle = k.col; c.lineWidth = 3.5 * d; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * (k.time ? g.fx[k.id] / k.time : 1)); c.stroke(); glyph(c, k.id, 11 * d); y += 46 * d;
  }
}
