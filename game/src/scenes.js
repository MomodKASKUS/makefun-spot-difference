// Twin Harbor — the three hand-drawn scenes.
//
// Every scene is drawn procedurally on a 560x500 panel. The left panel is the
// original; the right panel is the same drawing code with a set of named
// mutations switched on, one per difference. Because both panels run the exact
// same code (and the same seeded scatter), everything that is not a listed
// difference is pixel-identical — which is the whole point of the game.
//
// A scene exports: name, subtitle, diffs [{id,x,y,r,label}] in panel
// coordinates, and draw(ctx, right, t) where `right` is true for the mutated
// copy and `t` is seconds (frozen for screenshots).

export const PANEL_W = 560;
export const PANEL_H = 500;

// Deterministic scatter: reseeded at the start of every draw so the two
// panels sprinkle stars / grass / waves in exactly the same places.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function grad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function cloud(c, x, y, s, fill = 'rgba(255,255,255,.92)') {
  ell(c, x, y, 34 * s, 15 * s, fill);
  ell(c, x - 24 * s, y + 5 * s, 22 * s, 11 * s, fill);
  ell(c, x + 25 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(c, x + 2 * s, y - 10 * s, 20 * s, 13 * s, fill);
}
function gull(c, x, y, s, flap, col = '#33566b') {
  c.beginPath();
  c.moveTo(x - 13 * s, y + flap * s);
  c.quadraticCurveTo(x - 5 * s, y - 6 * s, x, y);
  c.quadraticCurveTo(x + 5 * s, y - 6 * s, x + 13 * s, y + flap * s);
  c.strokeStyle = col; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.stroke();
}
function cat(c, x, y, s, body = '#3b3f4a') {
  // Sitting cat, side-on: haunch, chest, head, ear triangles, curled tail.
  ell(c, x, y, 15 * s, 13 * s, body);
  ell(c, x + 7 * s, y - 12 * s, 10 * s, 13 * s, body);
  circ(c, x + 10 * s, y - 27 * s, 8.5 * s, body);
  poly(c, [[x + 3 * s, y - 33 * s], [x + 5 * s, y - 42 * s], [x + 9 * s, y - 34 * s]], body);
  poly(c, [[x + 12 * s, y - 34 * s], [x + 16 * s, y - 42 * s], [x + 18 * s, y - 32 * s]], body);
  c.beginPath();
  c.arc(x - 13 * s, y + 6 * s, 11 * s, Math.PI * 0.9, Math.PI * 1.95);
  c.strokeStyle = body; c.lineWidth = 4.5 * s; c.lineCap = 'round'; c.stroke();
  circ(c, x + 13.5 * s, y - 28 * s, 1.6 * s, '#ffd98a');
}
function crate(c, x, y, s, fill = '#b07a45') {
  rr(c, x, y, s, s, 3); c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(90,55,25,.55)'; c.lineWidth = 2; c.stroke();
  line(c, x + 3, y + 3, x + s - 3, y + s - 3, 'rgba(90,55,25,.4)', 2);
  line(c, x + s - 3, y + 3, x + 3, y + s - 3, 'rgba(90,55,25,.4)', 2);
}
function barrel(c, x, y, w, h, fill = '#8a5a34') {
  rr(c, x, y, w, h, 7); c.fillStyle = fill; c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)';
  c.fillRect(x, y + h * 0.22, w, 4); c.fillRect(x, y + h * 0.72, w, 4);
  ell(c, x + w / 2, y + 2, w / 2, 5, '#a9713f');
}
function lampPost(c, x, yBase, h, lit = true) {
  line(c, x, yBase, x, yBase - h, '#2e3d4d', 5);
  line(c, x - 9, yBase, x + 9, yBase, '#2e3d4d', 5);
  if (lit) {
    const g = c.createRadialGradient(x, yBase - h - 8, 2, x, yBase - h - 8, 30);
    g.addColorStop(0, 'rgba(255,214,120,.75)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    circ(c, x, yBase - h - 8, 30, g);
  }
  rr(c, x - 8, yBase - h - 18, 16, 20, 4);
  c.fillStyle = lit ? '#ffd873' : '#9fb4c0'; c.fill();
  c.strokeStyle = '#2e3d4d'; c.lineWidth = 2.5; c.stroke();
  poly(c, [[x - 11, yBase - h - 18], [x + 11, yBase - h - 18], [x, yBase - h - 28]], '#2e3d4d');
}

// ---------------------------------------------------------------- harbor ---
function drawHarbor(c, right, t) {
  const R = rng(101);
  c.fillStyle = grad(c, 0, 380, [[0, '#6fc3e7'], [0.55, '#bfe6ef'], [1, '#fdeecb']]);
  c.fillRect(0, 0, PANEL_W, 382);

  // Sun (difference: it shrinks and loses its rays on the right).
  const sunR = right ? 23 : 34;
  const glow = c.createRadialGradient(452, 88, 4, 452, 88, 95);
  glow.addColorStop(0, 'rgba(255,224,130,.85)'); glow.addColorStop(1, 'rgba(255,224,130,0)');
  circ(c, 452, 88, 95, glow);
  if (!right) {
    c.strokeStyle = 'rgba(255,183,71,.9)'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.05;
      c.beginPath();
      c.moveTo(452 + Math.cos(a) * 44, 88 + Math.sin(a) * 44);
      c.lineTo(452 + Math.cos(a) * 58, 88 + Math.sin(a) * 58);
      c.stroke();
    }
  }
  circ(c, 452, 88, sunR, '#ffd23e');
  circ(c, 452, 88, sunR - 7, '#ffe27a');

  cloud(c, 300, 54, 1.05);
  cloud(c, 70, 116, 0.8);
  if (!right) cloud(c, 168, 58, 0.72); // difference: a cloud goes missing
  cloud(c, 512, 176, 0.62, 'rgba(255,255,255,.8)');

  // Gulls (difference: the middle one is gone on the right).
  gull(c, 238, 128, 1, Math.sin(t * 3) * 2);
  if (!right) gull(c, 392, 150, 1.15, Math.sin(t * 3 + 1) * 2);
  gull(c, 330, 104, 0.8, Math.sin(t * 3 + 2) * 2);
  gull(c, 128, 168, 0.7, Math.sin(t * 3 + 3) * 2);

  // Far headlands.
  poly(c, [[0, 382], [0, 300], [90, 252], [190, 318], [250, 382]], '#7fa8a0');
  poly(c, [[560, 382], [560, 288], [470, 240], [392, 330], [350, 382]], '#8fb5a8');
  poly(c, [[0, 382], [0, 330], [120, 292], [230, 382]], '#67948799');

  // Lighthouse on its rocks (difference: red stripes turn teal).
  poly(c, [[28, 392], [52, 352], [96, 340], [138, 358], [152, 392]], '#5d6d7a');
  poly(c, [[52, 392], [74, 362], [118, 368], [136, 392]], '#4c5b68');
  const stripe = right ? '#1f9e9a' : '#e2483d';
  for (let i = 0; i < 5; i++) {
    const y = 356 - i * 34, wTop = 21 - i * 1.6, wBot = 22.6 - i * 1.6;
    poly(c, [[92 - wBot, y], [92 + wBot, y], [92 + wTop, y - 34], [92 - wTop, y - 34]],
      i % 2 ? '#fdf6ec' : stripe);
  }
  rr(c, 84, 300, 16, 22, 7); c.fillStyle = '#2e3d4d'; c.fill();
  circ(c, 92, 311, 4.5, '#ffd873');
  rr(c, 70, 182, 44, 10, 3); c.fillStyle = '#2e3d4d'; c.fill();
  rr(c, 78, 156, 28, 27, 3); c.fillStyle = '#ffe9a8'; c.fill();
  c.strokeStyle = '#2e3d4d'; c.lineWidth = 3; c.stroke();
  line(c, 92, 156, 92, 183, '#2e3d4d', 3);
  poly(c, [[72, 156], [112, 156], [92, 132]], '#e2483d');
  circ(c, 92, 128, 4, '#2e3d4d');
  const beam = c.createRadialGradient(92, 169, 2, 92, 169, 52);
  beam.addColorStop(0, 'rgba(255,233,168,.65)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
  circ(c, 92, 169, 52, beam);

  // Harbour houses.
  const houses = [
    { x: 168, w: 78, h: 92, wall: '#fdf1dc', roof: '#c65b4e' },
    { x: 252, w: 84, h: 108, wall: '#e8f3f7', roof: '#3e7ca6' },
    { x: 342, w: 76, h: 88, wall: '#fdeeda', roof: '#d98e4a' },
    { x: 424, w: 72, h: 100, wall: '#f3e9f7', roof: '#7a5fa0' },
  ];
  for (const [i, hs] of houses.entries()) {
    const base = 382, top = base - hs.h;
    rr(c, hs.x, top, hs.w, hs.h, 3); c.fillStyle = hs.wall; c.fill();
    poly(c, [[hs.x - 7, top + 4], [hs.x + hs.w + 7, top + 4], [hs.x + hs.w / 2, top - 34]], hs.roof);
    rr(c, hs.x + hs.w - 22, top - 26, 12, 24, 2); c.fillStyle = '#9a6a52'; c.fill();
    // door + windows; the middle house's round window goes dark (difference).
    rr(c, hs.x + hs.w / 2 - 10, base - 38, 20, 38, 8); c.fillStyle = '#6b4a35'; c.fill();
    circ(c, hs.x + hs.w / 2 + 5, base - 19, 2.4, '#ffd873');
    for (const wx of [hs.x + 13, hs.x + hs.w - 27]) {
      rr(c, wx, top + 26, 15, 19, 2); c.fillStyle = '#bfe3f2'; c.fill();
      c.strokeStyle = '#7c93a5'; c.lineWidth = 2; c.stroke();
      line(c, wx + 7.5, top + 26, wx + 7.5, top + 45, '#7c93a5', 1.6);
      rr(c, wx - 2, top + 45, 19, 5, 2); c.fillStyle = hs.roof; c.fill();
      circ(c, wx + 3, top + 44, 3, '#e86a92'); circ(c, wx + 11, top + 44, 3, '#f2a65a');
    }
    if (i === 1) {
      circ(c, hs.x + hs.w / 2, top + 24, 11, right ? '#42566b' : '#ffd873');
      c.beginPath(); c.arc(hs.x + hs.w / 2, top + 24, 11, 0, Math.PI * 2);
      c.strokeStyle = '#3e7ca6'; c.lineWidth = 3; c.stroke();
      line(c, hs.x + hs.w / 2 - 11, top + 24, hs.x + hs.w / 2 + 11, top + 24, '#3e7ca6', 2);
    }
  }

  // Bunting strung across the quay (difference: one flag changes colour).
  const flagCols = ['#e2483d', '#f2a65a', '#ffd23e', '#4caf7d', '#3e7ca6', '#e86a92'];
  c.beginPath(); c.moveTo(150, 252);
  c.quadraticCurveTo(320, 292, 516, 246);
  c.strokeStyle = 'rgba(46,61,77,.65)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 13; i++) {
    const u = 0.04 + i * 0.077;
    const x = (1 - u) * (1 - u) * 150 + 2 * (1 - u) * u * 320 + u * u * 516;
    const y = (1 - u) * (1 - u) * 252 + 2 * (1 - u) * u * 292 + u * u * 246;
    let col = flagCols[i % flagCols.length];
    if (right && i === 3) col = '#7a5fa0'; // green flag turns purple
    const sway = Math.sin(t * 2.4 + i) * 2;
    poly(c, [[x - 9, y], [x + 9, y], [x + sway, y + 19]], col);
  }

  // Quay wall + water.
  c.fillStyle = '#8d9aa5'; c.fillRect(0, 382, PANEL_W, 12);
  c.fillStyle = '#6e7d89'; c.fillRect(0, 390, PANEL_W, 4);
  c.fillStyle = grad(c, 394, 500, [[0, '#3fa7c4'], [1, '#1d6f96']]);
  c.fillRect(0, 394, PANEL_W, 106);
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = R() * 540 + 8, y = 402 + R() * 88, len = 12 + R() * 26;
    const wob = Math.sin(t * 1.6 + i * 1.7) * 2;
    c.beginPath(); c.moveTo(x, y + wob); c.lineTo(x + len, y + wob); c.stroke();
  }
  ell(c, 452, 420, 34, 6, 'rgba(255,210,62,.35)');
  ell(c, 92, 408, 26, 5, 'rgba(255,233,168,.3)');

  // Big sailboat (difference: the pennant on its mast is gone).
  const bob = Math.sin(t * 1.4) * 2.5;
  ell(c, 318, 462 + bob, 74, 8, 'rgba(10,60,85,.3)');
  line(c, 318, 322 + bob, 318, 438 + bob, '#6b4a35', 5);
  poly(c, [[324, 330 + bob], [324, 428 + bob], [392, 428 + bob]], '#fdf6ec');
  poly(c, [[324, 360 + bob], [324, 428 + bob], [368, 428 + bob]], '#f6e3c2');
  poly(c, [[312, 342 + bob], [312, 428 + bob], [262, 428 + bob]], '#eef6fa');
  line(c, 318, 322 + bob, 392, 430 + bob, 'rgba(46,61,77,.5)', 1.6);
  line(c, 318, 322 + bob, 254, 430 + bob, 'rgba(46,61,77,.5)', 1.6);
  if (!right) {
    const wave = Math.sin(t * 5) * 3;
    poly(c, [[318, 320 + bob], [348, 327 + bob + wave], [318, 336 + bob]], '#e2483d');
  }
  poly(c, [[248, 434 + bob], [396, 434 + bob], [372, 460 + bob], [272, 460 + bob]], '#c6453a');
  c.fillStyle = '#fdf6ec'; c.fillRect(248, 434 + bob, 148, 7);
  circ(c, 300, 449 + bob, 6, '#fdf6ec'); circ(c, 330, 449 + bob, 6, '#fdf6ec');
  circ(c, 360, 449 + bob, 6, '#fdf6ec');

  // Little rowing boat + buoy.
  const bob2 = Math.sin(t * 1.4 + 2) * 2;
  poly(c, [[438, 452 + bob2], [512, 452 + bob2], [496, 472 + bob2], [454, 472 + bob2]], '#d98e4a');
  c.fillStyle = '#fdf6ec'; c.fillRect(438, 452 + bob2, 74, 6);
  line(c, 470, 448 + bob2, 500, 428 + bob2, '#8a5a34', 4);
  crate(c, 462, 434 + bob2, 22);
  circ(c, 532, 492, 11, '#e2483d');
  c.fillStyle = '#fdf6ec'; c.fillRect(521, 488, 22, 7);
  circ(c, 532, 478, 4, '#ffd873');

  // Foreground dock, crates, barrels, lamp, and the harbour cat
  // (difference: the cat has wandered off on the right).
  c.fillStyle = '#9a6a45'; c.fillRect(0, 466, 238, 34);
  c.fillStyle = '#7d5535';
  for (let x = 6; x < 238; x += 30) c.fillRect(x, 466, 3, 34);
  c.fillRect(0, 466, 238, 5);
  crate(c, 26, 428, 38); crate(c, 30, 394, 32); crate(c, 68, 436, 30);
  barrel(c, 176, 424, 30, 44); barrel(c, 206, 432, 26, 36, '#7a4e2c');
  lampPost(c, 226, 466, 74);
  if (!right) cat(c, 128, 452, 1.05);
  // Coiled rope + fish basket details.
  c.beginPath(); c.arc(150, 478, 13, 0, Math.PI * 2);
  c.strokeStyle = '#c9a86a'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(150, 478, 7, 0, Math.PI * 2); c.stroke();
}

// ------------------------------------------------------------- night market ---
function lantern(c, x, y, s, col, t, phase) {
  const sway = Math.sin(t * 1.8 + phase) * 2.5;
  line(c, x, y - 26 * s, x + sway, y - 13 * s, 'rgba(20,16,40,.8)', 2);
  const g = c.createRadialGradient(x + sway, y, 2, x + sway, y, 34 * s);
  g.addColorStop(0, 'rgba(255,205,110,.55)'); g.addColorStop(1, 'rgba(255,205,110,0)');
  circ(c, x + sway, y, 34 * s, g);
  ell(c, x + sway, y, 15 * s, 17 * s, col);
  c.strokeStyle = 'rgba(120,40,30,.45)'; c.lineWidth = 1.6;
  for (const k of [-0.55, 0, 0.55]) {
    c.beginPath();
    c.ellipse(x + sway, y, Math.abs(15 * s * Math.cos(k * 1.4)) + 1, 17 * s, 0, 0, Math.PI * 2);
    c.stroke();
  }
  rr(c, x + sway - 6 * s, y - 20 * s, 12 * s, 5 * s, 2); c.fillStyle = '#8a5a34'; c.fill();
  line(c, x + sway, y + 17 * s, x + sway, y + 27 * s, '#e8b34b', 3);
}
function awning(c, x, y, w, colA, colB) {
  const n = 7, sw = w / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? colB : colA;
    c.beginPath();
    c.moveTo(x + i * sw, y + 26);
    c.lineTo(x + i * sw + 8, y);
    c.lineTo(x + (i + 1) * sw + 8, y);
    c.lineTo(x + (i + 1) * sw, y + 26);
    c.closePath(); c.fill();
    c.beginPath();
    c.arc(x + i * sw + sw / 2, y + 26, sw / 2, 0, Math.PI);
    c.fill();
  }
}
function stallFrame(c, x, w, topY, baseY, wood = '#7a5233') {
  line(c, x + 6, baseY, x + 6, topY, wood, 7);
  line(c, x + w - 6, baseY, x + w - 6, topY, wood, 7);
  rr(c, x - 4, baseY - 58, w + 8, 14, 3); c.fillStyle = '#96683f'; c.fill();
  rr(c, x + 2, baseY - 44, w - 4, 44, 3); c.fillStyle = '#6e4a2e'; c.fill();
  c.fillStyle = 'rgba(0,0,0,.16)';
  for (let px = x + 16; px < x + w - 8; px += 24) c.fillRect(px, baseY - 44, 3, 44);
}
function fruitPile(c, x, y, col, leaf = '#4caf7d') {
  const rows = [5, 4, 3];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      const fx = x + (i - (n - 1) / 2) * 21, fy = y - r * 17;
      circ(c, fx, fy, 11.5, col);
      circ(c, fx - 4, fy - 4, 3.4, 'rgba(255,255,255,.4)');
      ell(c, fx + 4, fy - 12, 5, 2.6, leaf, -0.6);
    }
  });
}

function drawMarket(c, right, t) {
  const R = rng(202);
  c.fillStyle = grad(c, 0, 500, [[0, '#1c1f4d'], [0.55, '#35306e'], [1, '#57407a']]);
  c.fillRect(0, 0, PANEL_W, PANEL_H);
  for (let i = 0; i < 90; i++) {
    const x = R() * 560, y = R() * 230, r = 0.8 + R() * 1.7;
    circ(c, x, y, r, `rgba(255,246,214,${0.35 + R() * 0.6})`);
  }
  // Moon (difference: crescent becomes full).
  const mg = c.createRadialGradient(478, 72, 4, 478, 72, 66);
  mg.addColorStop(0, 'rgba(255,240,190,.7)'); mg.addColorStop(1, 'rgba(255,240,190,0)');
  circ(c, 478, 72, 66, mg);
  circ(c, 478, 72, 30, '#f7e8b8');
  circ(c, 466, 62, 6, 'rgba(214,192,130,.7)');
  circ(c, 490, 84, 4.5, 'rgba(214,192,130,.7)');
  if (!right) circ(c, 494, 60, 26, '#26255c');

  // Rooftop silhouettes with lit windows.
  const roofs = [[0, 150, 120], [104, 118, 130], [222, 142, 118], [330, 112, 126], [446, 140, 114]];
  for (const [x, top, w] of roofs) {
    c.fillStyle = '#23204f'; c.fillRect(x, top, w, 500 - top);
    poly(c, [[x - 4, top], [x + w + 4, top], [x + w / 2, top - 30]], '#1a1840');
    for (let wy = top + 22; wy < 330; wy += 42) {
      for (let wx = x + 16; wx < x + w - 18; wx += 36) {
        if (R() > 0.45) {
          rr(c, wx, wy, 15, 20, 2);
          c.fillStyle = R() > 0.3 ? 'rgba(255,205,110,.9)' : 'rgba(160,190,230,.55)';
          c.fill();
        }
      }
    }
  }

  // Strings of festoon bulbs (difference: one bulb is out).
  const bulbCols = ['#ffd873', '#ff9d76', '#8fe3c0', '#ff8fb3', '#9fd0ff'];
  for (const [y0, sag] of [[104, 44], [150, 38]]) {
    c.beginPath(); c.moveTo(-6, y0);
    c.quadraticCurveTo(280, y0 + sag * 2, 566, y0 - 8);
    c.strokeStyle = 'rgba(10,8,30,.75)'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 15; i++) {
      const u = 0.03 + i * 0.067;
      const x = (1 - u) * (1 - u) * -6 + 2 * (1 - u) * u * 280 + u * u * 566;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * (y0 - 8);
      const out = right && y0 === 104 && i === 7;
      line(c, x, y, x, y + 7, 'rgba(10,8,30,.8)', 2);
      if (!out) {
        const g = c.createRadialGradient(x, y + 13, 1, x, y + 13, 17);
        g.addColorStop(0, 'rgba(255,220,140,.75)'); g.addColorStop(1, 'rgba(255,220,140,0)');
        circ(c, x, y + 13, 17, g);
      }
      circ(c, x, y + 13, 5.6, out ? '#4a4668' : bulbCols[i % bulbCols.length]);
    }
  }

  // Street.
  c.fillStyle = grad(c, 448, 500, [[0, '#4a3566'], [1, '#33234d']]);
  c.fillRect(0, 448, PANEL_W, 52);
  c.strokeStyle = 'rgba(255,220,160,.14)'; c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = R() * 530, y = 456 + R() * 38;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22 + R() * 30, y); c.stroke();
  }

  // Left stall: fruit (differences: awning stripes, apples become oranges).
  stallFrame(c, 26, 172, 238, 452);
  awning(c, 18, 196, 188, right ? '#2e9e7b' : '#e2483d', '#fdf3e3');
  rr(c, 40, 386, 66, 12, 3); c.fillStyle = '#96683f'; c.fill();
  fruitPile(c, 73, 378, right ? '#f28c28' : '#d63c32');
  rr(c, 118, 386, 66, 12, 3); c.fillStyle = '#96683f'; c.fill();
  fruitPile(c, 151, 378, '#8fce4e');
  crate(c, 44, 300, 34); fruitPile(c, 61, 296, '#f2c14e');
  crate(c, 128, 300, 34); fruitPile(c, 145, 296, '#b565d8');
  lantern(c, 40, 268, 0.85, '#e2483d', t, 0);
  lantern(c, 186, 268, 0.85, '#f2a65a', t, 2);

  // Centre stall: the tea house (difference: its sign now says PEA).
  stallFrame(c, 216, 150, 252, 452, '#6e4a2e');
  poly(c, [[206, 252], [376, 252], [348, 214], [234, 214]], '#8c3b54');
  poly(c, [[206, 252], [376, 252], [366, 264], [216, 264]], '#a34a66');
  rr(c, 252, 222, 78, 34, 6); c.fillStyle = '#fdf3e3'; c.fill();
  c.strokeStyle = '#8c3b54'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#8c3b54';
  c.font = '800 25px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(right ? 'PEA' : 'TEA', 291, 240);
  // Teapots and cups on the counter.
  for (const [tx, col] of [[244, '#3e7ca6'], [291, '#c65b4e'], [338, '#4caf7d']]) {
    ell(c, tx, 376, 19, 14, col);
    circ(c, tx, 361, 5, col);
    c.beginPath(); c.arc(tx + 19, 374, 8, -1.1, 1.1);
    c.strokeStyle = col; c.lineWidth = 4; c.stroke();
    poly(c, [[tx - 16, 370], [tx - 27, 362], [tx - 15, 380]], col);
    const steam = Math.sin(t * 2 + tx) * 2;
    c.beginPath();
    c.moveTo(tx + steam, 350);
    c.quadraticCurveTo(tx - 4 + steam, 338, tx + steam, 328);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.4; c.stroke();
  }
  for (const cx of [262, 316]) {
    rr(c, cx - 9, 388, 18, 10, 3); c.fillStyle = '#fdf3e3'; c.fill();
  }
  lantern(c, 232, 296, 1, '#e86a92', t, 1);
  lantern(c, 352, 296, 1, right ? '#3ec6c6' : '#ffd23e', t, 3); // difference

  // Right stall: flowers (difference: the big bouquet changes colour).
  stallFrame(c, 392, 148, 244, 452);
  awning(c, 386, 202, 160, '#7a5fa0', '#fdf3e3');
  const bouquet = (x, y, col, col2) => {
    poly(c, [[x - 13, y + 34], [x + 13, y + 34], [x + 8, y], [x - 8, y]], '#b07a45');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, fx = x + Math.cos(a) * 17, fy = y - 14 + Math.sin(a) * 13;
      circ(c, fx, fy, 8.5, i % 2 ? col2 : col);
      circ(c, fx, fy, 3, '#fff3c4');
    }
    circ(c, x, y - 14, 9, col); circ(c, x, y - 14, 3.4, '#fff3c4');
  };
  bouquet(430, 356, right ? '#4a90d9' : '#e86a92', right ? '#9fd0ff' : '#ffb3cd');
  bouquet(496, 356, '#f2c14e', '#ff9d76');
  bouquet(463, 300, '#b565d8', '#e3b3ff');
  lantern(c, 404, 272, 0.85, '#8fe3c0', t, 4);
  lantern(c, 528, 272, 0.85, '#ff8fb3', t, 5);

  // Crates, sacks, and the market cat (difference: cat is gone).
  crate(c, 196, 416, 36); crate(c, 368, 420, 32);
  ell(c, 158, 440, 20, 14, '#c9a86a'); ell(c, 412, 442, 18, 12, '#bfae8f');
  if (!right) cat(c, 214, 402, 0.95, '#8a7fa8');
  lampPost(c, 548, 452, 96);
}

// ------------------------------------------------------------ meadow cottage ---
function tree(c, x, y, s, fruitCol, R) {
  poly(c, [[x - 9 * s, y], [x + 9 * s, y], [x + 4 * s, y - 74 * s], [x - 4 * s, y - 74 * s]], '#7a5233');
  line(c, x, y - 52 * s, x - 34 * s, y - 86 * s, '#7a5233', 7 * s);
  line(c, x, y - 60 * s, x + 36 * s, y - 92 * s, '#7a5233', 7 * s);
  const blobs = [[0, -118, 52], [-42, -94, 38], [42, -96, 40], [-18, -140, 36], [24, -138, 34]];
  for (const [dx, dy, r] of blobs) circ(c, x + dx * s, y + dy * s, r * s, '#4e9e57');
  for (const [dx, dy, r] of blobs) circ(c, x + (dx - 8) * s, y + (dy - 8) * s, r * 0.62 * s, '#63b96b');
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2, d = R() * 52 * s;
    circ(c, x + Math.cos(a) * d, y - 112 * s + Math.sin(a) * d * 0.8, 6 * s, fruitCol);
    circ(c, x + Math.cos(a) * d - 2, y - 114 * s + Math.sin(a) * d * 0.8, 2 * s, 'rgba(255,255,255,.5)');
  }
}
function sheep(c, x, y, s, wool = '#fdfaf2') {
  line(c, x - 12 * s, y + 12 * s, x - 12 * s, y + 26 * s, '#4a4038', 4.5 * s);
  line(c, x + 12 * s, y + 12 * s, x + 12 * s, y + 26 * s, '#4a4038', 4.5 * s);
  for (const [dx, dy, r] of [[-16, 0, 15], [0, -8, 18], [16, 0, 15], [0, 4, 17], [-8, -14, 13], [10, -13, 13]]) {
    circ(c, x + dx * s, y + dy * s, r * s, wool);
  }
  ell(c, x + 27 * s, y - 4 * s, 10 * s, 8 * s, '#4a4038');
  ell(c, x + 21 * s, y - 12 * s, 6 * s, 3.4 * s, '#4a4038', -0.5);
  circ(c, x + 30 * s, y - 6 * s, 1.8 * s, '#fff');
}
function flowerPatch(c, x, y, col, col2, R, n = 16) {
  for (let i = 0; i < n; i++) {
    const fx = x + (R() - 0.5) * 104, fy = y + (R() - 0.5) * 34;
    line(c, fx, fy + 9, fx, fy, '#3e8e4f', 2);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circ(c, fx + Math.cos(a) * 4.4, fy + Math.sin(a) * 4.4, 3.6, i % 2 ? col2 : col);
    }
    circ(c, fx, fy, 2.6, '#fff3c4');
  }
}

function drawMeadow(c, right, t) {
  const R = rng(303);
  c.fillStyle = grad(c, 0, 330, [[0, '#7ecbf2'], [0.7, '#cdeffb'], [1, '#fef6d8']]);
  c.fillRect(0, 0, PANEL_W, 340);
  const glow = c.createRadialGradient(66, 64, 4, 66, 64, 84);
  glow.addColorStop(0, 'rgba(255,224,130,.85)'); glow.addColorStop(1, 'rgba(255,224,130,0)');
  circ(c, 66, 64, 84, glow);
  circ(c, 66, 64, 30, '#ffd23e'); circ(c, 66, 64, 23, '#ffe27a');
  cloud(c, 196, 62, 0.95);
  cloud(c, 356, 44, 0.75);
  cloud(c, 520, 150, 0.6, 'rgba(255,255,255,.85)');
  gull(c, 286, 120, 0.8, Math.sin(t * 3) * 2, '#4a7a99');

  // Kite (difference: red kite turns teal, tail bows and all).
  const kx = 238 + Math.sin(t * 0.9) * 6, ky = 108 + Math.cos(t * 1.2) * 5;
  const kiteCol = right ? '#1f9e9a' : '#e2483d';
  poly(c, [[kx, ky - 30], [kx + 22, ky], [kx, ky + 38], [kx - 22, ky]], kiteCol);
  poly(c, [[kx, ky - 30], [kx + 22, ky], [kx, ky]], 'rgba(255,255,255,.35)');
  line(c, kx - 22, ky, kx + 22, ky, 'rgba(0,0,0,.2)', 2);
  c.beginPath(); c.moveTo(kx, ky + 38);
  c.quadraticCurveTo(kx - 16, ky + 74, kx + 4, ky + 108);
  c.strokeStyle = 'rgba(46,61,77,.6)'; c.lineWidth = 1.8; c.stroke();
  for (let i = 0; i < 4; i++) {
    const u = 0.18 + i * 0.24;
    const bx = (1 - u) * (1 - u) * kx + 2 * (1 - u) * u * (kx - 16) + u * u * (kx + 4);
    const by = (1 - u) * (1 - u) * (ky + 38) + 2 * (1 - u) * u * (ky + 74) + u * u * (ky + 108);
    poly(c, [[bx, by], [bx - 9, by - 5], [bx - 9, by + 6]], kiteCol);
    poly(c, [[bx, by], [bx + 9, by - 5], [bx + 9, by + 6]], '#ffd23e');
  }

  // Hot-air balloon (difference: its middle stripe changes colour).
  const bx = 452 + Math.sin(t * 0.5) * 4, by = 96 + Math.cos(t * 0.7) * 4;
  const stripes = ['#e2483d', '#f2a65a', right ? '#3e7ca6' : '#ffd23e', '#4caf7d', '#7a5fa0'];
  c.save();
  c.beginPath(); c.ellipse(bx, by, 40, 46, 0, 0, Math.PI * 2); c.clip();
  stripes.forEach((col, i) => { c.fillStyle = col; c.fillRect(bx - 40 + i * 16, by - 46, 16, 92); });
  ell(c, bx - 14, by - 16, 12, 22, 'rgba(255,255,255,.28)', 0.3);
  c.restore();
  poly(c, [[bx - 16, by + 40], [bx + 16, by + 40], [bx + 10, by + 58], [bx - 10, by + 58]], '#8c3b54');
  line(c, bx - 14, by + 40, bx - 11, by + 62, '#6b4a35', 2);
  line(c, bx + 14, by + 40, bx + 11, by + 62, '#6b4a35', 2);
  rr(c, bx - 13, by + 62, 26, 20, 3); c.fillStyle = '#a9713f'; c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(bx - 13, by + 70, 26, 3);

  // Rolling hills.
  ell(c, 60, 430, 330, 150, '#8fd07a');
  ell(c, 520, 420, 320, 160, '#7cc46a');
  ell(c, 280, 560, 430, 190, '#5fb457');
  // Winding path to the cottage.
  c.beginPath();
  c.moveTo(196, 500);
  c.quadraticCurveTo(220, 430, 186, 392);
  c.quadraticCurveTo(168, 368, 176, 348);
  c.lineTo(206, 348);
  c.quadraticCurveTo(202, 380, 228, 420);
  c.quadraticCurveTo(252, 458, 262, 500);
  c.closePath(); c.fillStyle = '#ecd9ac'; c.fill();

  // Cottage (difference: no chimney smoke on the right).
  rr(c, 116, 272, 118, 82, 4); c.fillStyle = '#fdf3e3'; c.fill();
  poly(c, [[104, 276], [246, 276], [175, 222]], '#c65b4e');
  poly(c, [[104, 276], [246, 276], [238, 288], [112, 288]], '#a34a3e');
  rr(c, 204, 228, 18, 34, 3); c.fillStyle = '#9a6a52'; c.fill();
  rr(c, 200, 222, 26, 9, 3); c.fillStyle = '#7d5535'; c.fill();
  if (!right) {
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.22 + i * 0.25) % 1);
      circ(c, 213 - u * 24 + Math.sin(t + i) * 3, 214 - u * 52, 7 + u * 11,
        `rgba(255,255,255,${0.85 - u * 0.55})`);
    }
  }
  rr(c, 162, 306, 27, 48, 12); c.fillStyle = '#3e7ca6'; c.fill();
  circ(c, 183, 331, 2.6, '#ffd873');
  for (const wx of [128, 202]) {
    rr(c, wx, 296, 22, 24, 3); c.fillStyle = '#bfe3f2'; c.fill();
    c.strokeStyle = '#7c93a5'; c.lineWidth = 2.4; c.stroke();
    line(c, wx + 11, 296, wx + 11, 320, '#7c93a5', 2);
    rr(c, wx - 3, 320, 28, 7, 3); c.fillStyle = '#c65b4e'; c.fill();
    circ(c, wx + 5, 319, 3.4, '#e86a92'); circ(c, wx + 14, 319, 3.4, '#f2a65a');
    circ(c, wx + 22, 319, 3.4, '#e86a92');
  }
  circ(c, 175, 262, 10, '#ffd873');
  c.beginPath(); c.arc(175, 262, 10, 0, Math.PI * 2);
  c.strokeStyle = '#a34a3e'; c.lineWidth = 3; c.stroke();

  // Apple tree (difference: red apples turn golden).
  tree(c, 66, 392, 0.92, right ? '#f2c14e' : '#e2483d', R);

  // Windmill on the hill (difference: a sail is missing).
  poly(c, [[428, 356], [476, 356], [466, 252], [438, 252]], '#fdf3e3');
  poly(c, [[428, 356], [476, 356], [472, 322], [432, 322]], '#e8dcc4');
  poly(c, [[432, 252], [472, 252], [452, 224]], '#8c3b54');
  rr(c, 444, 318, 17, 38, 8); c.fillStyle = '#6b4a35'; c.fill();
  rr(c, 444, 276, 16, 18, 3); c.fillStyle = '#bfe3f2'; c.fill();
  c.strokeStyle = '#7c93a5'; c.lineWidth = 2; c.stroke();
  const hubX = 452, hubY = 240, spin = t * 0.35 + 0.5;
  const sails = right ? 3 : 4;
  for (let i = 0; i < sails; i++) {
    const a = spin + (i / 4) * Math.PI * 2;
    const ex = hubX + Math.cos(a) * 58, ey = hubY + Math.sin(a) * 58;
    const px = Math.cos(a + Math.PI / 2) * 11, py = Math.sin(a + Math.PI / 2) * 11;
    poly(c, [[hubX, hubY], [ex, ey], [ex + px, ey + py]], 'rgba(253,246,236,.95)');
    line(c, hubX, hubY, ex, ey, '#8a5a34', 4);
  }
  circ(c, hubX, hubY, 7, '#8c3b54');

  // Fence across the middle field.
  c.strokeStyle = '#a9713f'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(238, 372); c.lineTo(560, 352); c.stroke();
  c.beginPath(); c.moveTo(238, 390); c.lineTo(560, 370); c.stroke();
  for (let x = 246; x <= 552; x += 38) {
    const y = 372 - (x - 238) * 0.062;
    line(c, x, y - 14, x, y + 24, '#96683f', 6);
  }

  // Sheep (difference: the middle sheep turns black).
  sheep(c, 300, 404, 0.95);
  sheep(c, 372, 424, 1.05, right ? '#4a4038' : '#fdfaf2');
  sheep(c, 268, 446, 0.8);

  // Pond with a duck (difference: the duck has paddled off).
  ell(c, 468, 458, 84, 32, '#7fd0e8');
  ell(c, 468, 454, 72, 25, '#a5e2f2');
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2;
  for (const [x, y, len] of [[424, 448, 26], [486, 468, 32], [448, 476, 20]]) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
  }
  for (const gx of [398, 404, 532, 538]) {
    line(c, gx, 446, gx - 3, 420, '#3e8e4f', 3);
    ell(c, gx - 3, 416, 3.4, 8, '#8a5a34');
  }
  if (!right) {
    const dx = 462 + Math.sin(t * 0.8) * 5, dy = 452 + Math.cos(t * 1.6) * 1.6;
    ell(c, dx, dy, 19, 11, '#fdfaf2');
    poly(c, [[dx - 17, dy - 2], [dx - 27, dy - 10], [dx - 12, dy + 3]], '#e8e0cc');
    circ(c, dx + 15, dy - 11, 8.5, '#fdfaf2');
    poly(c, [[dx + 22, dy - 12], [dx + 33, dy - 9], [dx + 22, dy - 6]], '#f28c28');
    circ(c, dx + 17, dy - 13, 1.8, '#2e3d4d');
    ell(c, dx - 2, dy - 2, 10, 6, '#e8e0cc', -0.25);
  }

  // Flower meadows (difference: the front patch changes colour).
  flowerPatch(c, 330, 478, '#e86a92', '#ffb3cd', R, 13);
  flowerPatch(c, 96, 452, right ? '#7a5fa0' : '#e2483d', right ? '#b565d8' : '#ff9d76', R, 17);
  flowerPatch(c, 520, 402, '#f2c14e', '#fff3c4', R, 10);
  // Grass tufts everywhere.
  c.strokeStyle = 'rgba(46,125,60,.55)'; c.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = R() * 550 + 5, y = 366 + R() * 128;
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x - 3, y - 8);
    c.moveTo(x + 3, y); c.lineTo(x + 4, y - 9);
    c.stroke();
  }
  // Butterflies.
  for (const [ox, oy, col] of [[150, 180, '#e86a92'], [330, 210, '#f2a65a']]) {
    const fx = ox + Math.sin(t * 1.3 + ox) * 10, fy = oy + Math.cos(t * 1.7 + oy) * 6;
    const flap = 0.55 + Math.abs(Math.sin(t * 9 + ox)) * 0.45;
    ell(c, fx - 6 * flap, fy, 7 * flap, 5, col, -0.5);
    ell(c, fx + 6 * flap, fy, 7 * flap, 5, col, 0.5);
    line(c, fx, fy - 5, fx, fy + 6, '#4a4038', 2.4);
  }
}

// ------------------------------------------------------------------ scenes ---
export const SCENES = [
  {
    id: 'harbor',
    name: 'Twin Harbor',
    subtitle: 'Dawn on the quay',
    draw: drawHarbor,
    diffs: [
      { id: 'sun', x: 452, y: 88, r: 52, label: 'The sun shrank and lost its rays' },
      { id: 'cloud', x: 168, y: 58, r: 44, label: 'A little cloud drifted away' },
      { id: 'lighthouse', x: 92, y: 272, r: 52, label: 'The lighthouse stripes turned teal' },
      { id: 'window', x: 294, y: 298, r: 34, label: 'The round window went dark' },
      { id: 'pennant', x: 333, y: 328, r: 36, label: 'The sailboat lost its red pennant' },
      { id: 'gull', x: 392, y: 150, r: 36, label: 'One gull flew off' },
      { id: 'bunting', x: 244, y: 276, r: 36, label: 'A bunting flag turned purple' },
      { id: 'cat', x: 132, y: 440, r: 40, label: 'The harbour cat wandered off' },
    ],
  },
  {
    id: 'market',
    name: 'Lantern Market',
    subtitle: 'A night among the stalls',
    draw: drawMarket,
    diffs: [
      { id: 'moon', x: 478, y: 72, r: 44, label: 'The crescent moon filled in' },
      { id: 'bulb', x: 280, y: 159, r: 32, label: 'One festoon bulb went out' },
      { id: 'awning', x: 112, y: 214, r: 52, label: 'The fruit stall awning turned green' },
      { id: 'fruit', x: 73, y: 362, r: 46, label: 'The apples became oranges' },
      { id: 'sign', x: 291, y: 239, r: 48, label: 'TEA became PEA' },
      { id: 'lantern', x: 352, y: 296, r: 40, label: 'A lantern turned turquoise' },
      { id: 'flowers', x: 430, y: 342, r: 46, label: 'The bouquet turned blue' },
      { id: 'cat', x: 218, y: 390, r: 40, label: 'The market cat slipped away' },
    ],
  },
  {
    id: 'meadow',
    name: 'Windmill Meadow',
    subtitle: 'A cottage, a kite, a duck',
    draw: drawMeadow,
    diffs: [
      { id: 'balloon', x: 452, y: 96, r: 54, label: 'A balloon stripe turned blue' },
      { id: 'kite', x: 238, y: 112, r: 44, label: 'The kite turned teal' },
      { id: 'smoke', x: 202, y: 188, r: 44, label: 'The chimney smoke vanished' },
      { id: 'apples', x: 66, y: 288, r: 56, label: 'The apples turned golden' },
      { id: 'windmill', x: 452, y: 240, r: 62, label: 'The windmill lost a sail' },
      { id: 'sheep', x: 372, y: 420, r: 46, label: 'One sheep turned black' },
      { id: 'duck', x: 466, y: 448, r: 42, label: 'The duck paddled off' },
      { id: 'flowers', x: 96, y: 452, r: 50, label: 'The flower patch turned purple' },
    ],
  },
];
