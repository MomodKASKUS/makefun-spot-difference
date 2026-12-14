// Twin Scenes — a spot-the-difference game.
//
// Two near-identical pictures sit side by side. Eight details differ between
// them; click either picture on a difference to ring it on both. Three
// hand-drawn scenes (harbor, night market, meadow), a countdown, hints,
// streak scoring, full keyboard play, and synthesized sound.
//
// Screenshot states (used for screenshots/, frozen and deterministic):
//   ?shot=start                     title over the harbor scene
//   ?shot=play&level=1&found=sun,lighthouse,cat&time=134&score=340
//   ?shot=play&level=2&found=moon,sign&hint=bulb
//   ?shot=end&level=3               scene-complete card

import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import { sfx, unlockAudio, setMuted, isMuted } from './audio.js';

const W = 1280, H = 840;
const PANEL_Y = 122;
const PANEL_X = [36, 684];
const LEVEL_TIME = 180;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  state: 'title', // title | play | pause | complete | timeup
  level: 0,
  found: new Set(),
  score: 0,
  levelScore: 0,
  totalScoreAtLevelStart: 0,
  timeLeft: LEVEL_TIME,
  hints: 3,
  mistakes: 0,
  streak: 0,
  bestStreak: 0,
  toast: null, // {text, until}
  wrong: [], // {panel, x, y, at}
  hintMark: null, // {diff, until}
  reveal: false,
  mouse: null, // {x, y} in logical canvas coords
  cursor: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  buttons: [],
  elapsed: 0,
};

function scene() { return SCENES[game.level]; }
function remaining() { return scene().diffs.length - game.found.size; }
function announce(text) { if (statusEl) statusEl.textContent = text; }

function loadBest() {
  try { return JSON.parse(localStorage.getItem('twin-scenes-best') || '{}'); }
  catch { return {}; }
}
function saveBest() {
  try {
    const best = loadBest();
    const id = scene().id;
    if (!best[id] || game.levelScore > best[id]) best[id] = game.levelScore;
    localStorage.setItem('twin-scenes-best', JSON.stringify(best));
  } catch { /* private mode: best scores are a nicety, not a requirement */ }
}

function startLevel(level, keepScore = false) {
  game.level = Math.max(0, Math.min(SCENES.length - 1, level));
  game.found = new Set();
  game.levelScore = 0;
  if (!keepScore) game.score = 0;
  game.totalScoreAtLevelStart = game.score;
  game.timeLeft = LEVEL_TIME;
  game.hints = 3;
  game.mistakes = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.toast = null;
  game.wrong = [];
  game.hintMark = null;
  game.reveal = false;
  game.state = 'play';
  announce(`${scene().name}: find ${scene().diffs.length} differences.`);
}

function markAt(panel, x, y) {
  if (game.state !== 'play') return;
  const hit = scene().diffs.find((d) =>
    !game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    game.found.add(hit.id);
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const gained = 100 + (game.streak - 1) * 15;
    game.levelScore += gained;
    game.score += gained;
    game.toast = { text: `✓ ${hit.label}  +${gained}`, until: game.elapsed + 2.6 };
    if (game.hintMark && game.hintMark.diff.id === hit.id) game.hintMark = null;
    sfx.found(game.streak - 1);
    announce(`${hit.label}. ${remaining()} remaining.`);
    if (remaining() === 0) completeLevel();
  } else {
    // Clicking an already-found ring is not a mistake.
    const already = scene().diffs.some((d) =>
      game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
    if (already) return;
    game.mistakes += 1;
    game.streak = 0;
    game.levelScore = Math.max(0, game.levelScore - 25);
    game.score = Math.max(game.totalScoreAtLevelStart, game.score - 25);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.wrong.push({ panel, x, y, at: game.elapsed });
    game.toast = { text: '✗ No difference there  −25 · −5s', until: game.elapsed + 1.6 };
    sfx.wrong();
    announce(`No difference there. ${remaining()} remaining.`);
  }
}

function completeLevel() {
  const bonus = Math.round(game.timeLeft) * 2;
  game.levelScore += bonus;
  game.score += bonus;
  game.state = 'complete';
  saveBest();
  sfx.win();
  announce(`${scene().name} complete. Score ${game.score}.`);
}

function useHint() {
  if (game.state !== 'play' || game.hints <= 0) return;
  const left = scene().diffs.filter((d) => !game.found.has(d.id));
  if (!left.length) return;
  const diff = left[Math.floor(Math.random() * left.length)];
  game.hints -= 1;
  game.streak = 0;
  game.levelScore = Math.max(0, game.levelScore - 50);
  game.score = Math.max(game.totalScoreAtLevelStart, game.score - 50);
  game.hintMark = { diff, until: game.elapsed + 2.4 };
  game.toast = { text: '💡 One difference is pulsing…  −50', until: game.elapsed + 2.0 };
  sfx.hint();
}

// ------------------------------------------------------------- shot states ---
function applyShotState() {
  const level = Math.max(1, Math.min(SCENES.length, Number(params.get('level') || 1))) - 1;
  startLevel(level);
  game.score = Number(params.get('score') || 0);
  game.levelScore = game.score;
  game.totalScoreAtLevelStart = 0;
  game.timeLeft = Number(params.get('time') || 134);
  game.hints = Number(params.get('hints') || 2);
  const foundIds = (params.get('found') || '').split(',').filter(Boolean);
  for (const id of foundIds) {
    if (scene().diffs.some((d) => d.id === id)) game.found.add(id);
  }
  const hintId = params.get('hint');
  if (hintId) {
    const diff = scene().diffs.find((d) => d.id === hintId);
    if (diff) game.hintMark = { diff, until: Infinity };
  }
  if (shot === 'start') {
    game.state = 'title';
    game.timeLeft = LEVEL_TIME;
    game.score = 0;
    game.levelScore = 0;
    game.hints = 3;
  }
  if (shot === 'end') {
    for (const d of scene().diffs) game.found.add(d.id);
    game.state = 'complete';
    game.timeLeft = 74;
    game.mistakes = 1;
    game.bestStreak = 5;
  }
  game.elapsed = 2.4; // frozen animation clock: identical bytes every run
}

// ----------------------------------------------------------------- drawing ---
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pill(x, y, w, h, fill) { rr(x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); }
function text(str, x, y, font, fill, align = 'center') {
  ctx.font = font; ctx.fillStyle = fill;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#17263d'); g.addColorStop(0.6, '#1d3350'); g.addColorStop(1, '#142138');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Faint twin-rings motif behind everything.
  ctx.strokeStyle = 'rgba(120,190,230,.07)'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(150, 120, 190, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(1150, 760, 220, 0, Math.PI * 2); ctx.stroke();
}

function drawHeader() {
  text('TWIN SCENES', 38, 40, `800 30px ${FONT}`, '#fdf6ec', 'left');
  text(`Spot the difference · scene ${game.level + 1} of ${SCENES.length} — ${scene().name}`,
    38, 72, `600 16px ${FONT}`, '#9fc6dd', 'left');

  // The counter: the heart of the game, impossible to miss.
  const total = scene().diffs.length, found = game.found.size;
  pill(452, 22, 376, 58, '#fdf6ec');
  text(`${found} of ${total} found`, 566, 52, `800 27px ${FONT}`, '#1d3350');
  pill(676, 34, 138, 34, remaining() ? '#e2483d' : '#2e9e5b');
  text(remaining() ? `${remaining()} remaining` : 'all found!', 745, 52,
    `800 18px ${FONT}`, '#ffffff');

  const mins = Math.floor(Math.max(0, game.timeLeft) / 60);
  const secs = Math.floor(Math.max(0, game.timeLeft) % 60);
  const urgent = game.timeLeft <= 30 && game.state === 'play';
  pill(1006, 26, 104, 50, urgent ? '#e2483d' : 'rgba(253,246,236,.12)');
  text(`⏱ ${mins}:${String(secs).padStart(2, '0')}`, 1058, 52,
    `800 23px ${FONT}`, urgent ? '#ffffff' : '#fdf6ec');
  pill(1124, 26, 120, 50, 'rgba(253,246,236,.12)');
  text(`★ ${game.score}`, 1184, 52, `800 23px ${FONT}`, '#ffd873');
  if (game.streak >= 2 && game.state === 'play') {
    text(`🔥 streak ×${game.streak}`, 1184, 92, `700 15px ${FONT}`, '#ffb37a');
  }
}

function drawPanel(panel) {
  const x = PANEL_X[panel];
  // Frame + soft shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  rr(x - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 18);
  ctx.fillStyle = '#fdf6ec'; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(x, PANEL_Y, PANEL_W, PANEL_H, 13); ctx.clip();
  ctx.translate(x, PANEL_Y);
  scene().draw(ctx, panel === 1, game.elapsed);

  const pulse = 1 + Math.sin(game.elapsed * 4) * 0.05;
  // Found markers: a green ring on BOTH pictures, with a check badge.
  for (const d of scene().diffs) {
    if (!game.found.has(d.id)) continue;
    const r = Math.min(d.r, 44) * pulse;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#22b573'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x + r * 0.72, d.y - r * 0.72, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#22b573'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    text('✓', d.x + r * 0.72, d.y - r * 0.72 + 1, `800 15px ${FONT}`, '#ffffff');
  }
  // Revealed answers after time-up: dashed amber rings.
  if (game.reveal) {
    ctx.setLineDash([8, 7]);
    for (const d of scene().diffs) {
      if (game.found.has(d.id)) continue;
      ctx.beginPath(); ctx.arc(d.x, d.y, Math.min(d.r, 44), 0, Math.PI * 2);
      ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // Hint: a pulsing dashed ring around one unfound difference.
  if (game.hintMark && game.elapsed < game.hintMark.until) {
    const d = game.hintMark.diff;
    const r = Math.min(d.r, 46) + 8 + Math.sin(game.elapsed * 6) * 5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5; ctx.stroke();
    ctx.setLineDash([]);
    text('💡', d.x, d.y - r - 14, `24px ${FONT}`, '#ffb703');
  }
  // Wrong clicks: a fading red X.
  for (const w of game.wrong) {
    if (w.panel !== panel) continue;
    const age = game.elapsed - w.at;
    if (age > 0.9) continue;
    ctx.globalAlpha = 1 - age / 0.9;
    ctx.strokeStyle = '#e2483d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.x - 14, w.y - 14); ctx.lineTo(w.x + 14, w.y + 14);
    ctx.moveTo(w.x + 14, w.y - 14); ctx.lineTo(w.x - 14, w.y + 14);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Keyboard ring / mouse magnifier.
  if (game.state === 'play' && game.cursor.visible && game.cursor.panel === panel) {
    const { x: cx, y: cy } = game.cursor;
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#1d6fb8'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#1d6fb8'; ctx.fill();
  }
  ctx.restore();

  text(panel === 0 ? 'ORIGINAL' : 'THE TWIN — what changed?',
    x + PANEL_W / 2, PANEL_Y - 16, `800 15px ${FONT}`,
    panel === 0 ? '#9fc6dd' : '#ffd873');
}

function drawSpine() {
  // Centre spine: one dot per difference, green as they are found.
  const cx = W / 2;
  text('≠', cx, PANEL_Y + 26, `800 34px ${FONT}`, '#ffd873');
  scene().diffs.forEach((d, i) => {
    const y = PANEL_Y + 84 + i * 46;
    ctx.beginPath(); ctx.arc(cx, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = game.found.has(d.id) ? '#22b573' : 'rgba(253,246,236,.16)';
    ctx.fill();
    ctx.strokeStyle = game.found.has(d.id) ? '#22b573' : 'rgba(253,246,236,.4)';
    ctx.lineWidth = 2; ctx.stroke();
    text(game.found.has(d.id) ? '✓' : '?', cx, y + 1, `800 16px ${FONT}`,
      game.found.has(d.id) ? '#ffffff' : '#9fc6dd');
  });
}

function button(id, x, y, w, h, label, opts = {}) {
  const hover = game.mouse && game.mouse.x >= x && game.mouse.x <= x + w &&
    game.mouse.y >= y && game.mouse.y <= y + h;
  rr(x, y, w, h, 12);
  ctx.fillStyle = opts.primary ? (hover ? '#f0564a' : '#e2483d')
    : opts.active ? '#2e6ea6'
    : opts.light ? (hover ? '#e8f3f7' : '#f3ead9')
    : hover ? 'rgba(253,246,236,.24)' : 'rgba(253,246,236,.12)';
  ctx.fill();
  if (opts.active) { ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 2.4; ctx.stroke(); }
  if (opts.light) { ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 2; ctx.stroke(); }
  text(label, x + w / 2, y + h / 2 + 1, `700 ${opts.size || 17}px ${FONT}`,
    opts.disabled ? 'rgba(253,246,236,.4)' : opts.light ? '#1d3350' : '#fdf6ec');
  if (!opts.disabled) game.buttons.push({ id, x, y, w, h });
}

function drawFooter() {
  const y = 648;
  // Scene tabs.
  SCENES.forEach((s, i) => {
    button(`level:${i}`, 36 + i * 196, y, 184, 46,
      `${i + 1} · ${s.name}`, { active: i === game.level, size: 16 });
  });
  button('hint', 640, y, 150, 46, `💡 Hint ×${game.hints}`, { disabled: game.hints <= 0 });
  button('restart', 802, y, 132, 46, '↻ Restart');
  button('pause', 946, y, 132, 46, game.state === 'pause' ? '▶ Resume' : '⏸ Pause');
  button('sound', 1090, y, 154, 46, isMuted() ? '🔇 Sound off' : '🔊 Sound on');

  // Progress bar.
  const total = scene().diffs.length;
  rr(36, y + 62, W - 72, 12, 6);
  ctx.fillStyle = 'rgba(253,246,236,.14)'; ctx.fill();
  if (game.found.size) {
    rr(36, y + 62, (W - 72) * (game.found.size / total), 12, 6);
    ctx.fillStyle = '#22b573'; ctx.fill();
  }
  text('Click either picture where they differ  ·  Arrow keys / WASD move the ring, Enter marks it  ·  H hint  ·  R restart  ·  P pause  ·  1–3 scene',
    W / 2, y + 100, `600 16px ${FONT}`, '#9fc6dd');

  // Toast: what the difference was, right where eyes already are.
  if (game.toast && game.elapsed < game.toast.until) {
    ctx.font = `700 19px ${FONT}`;
    const w = ctx.measureText(game.toast.text).width + 44;
    pill(W / 2 - w / 2, 596, w, 42, 'rgba(20,33,56,.92)');
    ctx.strokeStyle = 'rgba(255,216,115,.7)'; ctx.lineWidth = 2;
    rr(W / 2 - w / 2, 596, w, 42, 21); ctx.stroke();
    text(game.toast.text, W / 2, 618, `700 19px ${FONT}`, '#fdf6ec');
  }
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(10,18,32,.62)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
  rr(x, y, w, h, 24); ctx.fillStyle = '#fdf6ec'; ctx.fill();
  ctx.restore();
  return { x, y };
}

function drawTitle() {
  const { x, y } = overlayCard(680, 520);
  const cx = W / 2;
  text('👀', cx, y + 58, `44px ${FONT}`, '#1d3350');
  text('TWIN SCENES', cx, y + 112, `800 46px ${FONT}`, '#1d3350');
  text('Spot the difference', cx, y + 148, `700 21px ${FONT}`, '#c6453a');
  text('Two pictures, side by side. Eight details have quietly', cx, y + 192,
    `600 18px ${FONT}`, '#42566b');
  text('changed in the twin — ring them all before time runs out.', cx, y + 218,
    `600 18px ${FONT}`, '#42566b');
  const best = loadBest();
  SCENES.forEach((s, i) => {
    const bx = x + 36 + i * 208;
    rr(bx, y + 248, 196, 104, 16);
    ctx.fillStyle = i === game.level ? '#e8f3f7' : '#f3ead9'; ctx.fill();
    ctx.strokeStyle = i === game.level ? '#2e6ea6' : '#d8c9a8'; ctx.lineWidth = 2.4; ctx.stroke();
    text(`${i + 1}`, bx + 98, y + 276, `800 24px ${FONT}`, '#c6453a');
    text(s.name, bx + 98, y + 306, `800 17px ${FONT}`, '#1d3350');
    text(best[s.id] ? `best ★ ${best[s.id]}` : '8 differences', bx + 98, y + 330,
      `600 14px ${FONT}`, '#7c93a5');
    game.buttons.push({ id: `level:${i}`, x: bx, y: y + 248, w: 196, h: 104 });
  });
  button('start', cx - 130, y + 380, 260, 58, '▶  Start spotting', { primary: true, size: 21 });
  text('Mouse or keyboard · hints cost 50 · wrong clicks cost 25 and 5 seconds',
    cx, y + 472, `600 15px ${FONT}`, '#7c93a5');
}

function stars() {
  let n = 1;
  if (game.mistakes <= 2) n += 1;
  if (game.timeLeft >= 45 && game.hints >= 2) n += 1;
  return n;
}

function drawComplete() {
  const { y } = overlayCard(600, 470);
  const cx = W / 2;
  const last = game.level === SCENES.length - 1;
  text(last ? '🏆' : '🎉', cx, y + 56, `46px ${FONT}`, '#1d3350');
  text(last ? 'All three scenes solved!' : `${scene().name} solved!`, cx, y + 110,
    `800 36px ${FONT}`, '#1d3350');
  const n = stars();
  text('★'.repeat(n) + '☆'.repeat(3 - n), cx, y + 156, `800 44px ${FONT}`, '#f2a65a');
  const mins = Math.floor(game.timeLeft / 60), secs = Math.floor(game.timeLeft % 60);
  text(`Time to spare ${mins}:${String(secs).padStart(2, '0')}  ·  mistakes ${game.mistakes}  ·  best streak ×${game.bestStreak}`,
    cx, y + 204, `600 18px ${FONT}`, '#42566b');
  text(`Scene score ★ ${game.levelScore}      Total ★ ${game.score}`, cx, y + 240,
    `800 22px ${FONT}`, '#1d3350');
  if (!last) {
    button('next', cx - 270, y + 282, 258, 56, `Next: ${SCENES[game.level + 1].name} →`,
      { primary: true, size: 19 });
    button('replay', cx + 12, y + 282, 258, 56, '↻ Replay scene', { light: true, size: 19 });
  } else {
    button('again', cx - 270, y + 282, 258, 56, '↻ Play again from scene 1',
      { primary: true, size: 18 });
    button('replay', cx + 12, y + 282, 258, 56, '↻ Replay this scene', { light: true, size: 19 });
  }
  button('title', cx - 130, y + 356, 260, 50, 'All scenes', { light: true, size: 18 });
}

function drawTimeUp() {
  const { y } = overlayCard(580, 420);
  const cx = W / 2;
  text('⏰', cx, y + 56, `46px ${FONT}`, '#1d3350');
  text("Time's up!", cx, y + 110, `800 38px ${FONT}`, '#1d3350');
  text(`You found ${game.found.size} of ${scene().diffs.length} — ${remaining()} stayed hidden.`,
    cx, y + 156, `600 19px ${FONT}`, '#42566b');
  text(`Score ★ ${game.score}`, cx, y + 198, `800 22px ${FONT}`, '#1d3350');
  button('retry', cx - 262, y + 240, 252, 56, '↻ Try again', { primary: true, size: 20 });
  button('reveal', cx + 10, y + 240, 252, 56,
    game.reveal ? 'Hide the answers' : '👀 Show me', { light: true, size: 20 });
  button('title', cx - 130, y + 318, 260, 50, 'All scenes', { light: true, size: 18 });
}

function drawPause() {
  const { y } = overlayCard(460, 300);
  const cx = W / 2;
  text('⏸ Paused', cx, y + 70, `800 38px ${FONT}`, '#1d3350');
  text(`${remaining()} differences still hiding in ${scene().name}.`, cx, y + 118,
    `600 18px ${FONT}`, '#42566b');
  button('pause', cx - 130, y + 156, 260, 56, '▶ Resume', { primary: true, size: 20 });
  button('title', cx - 130, y + 228, 260, 48, 'All scenes', { light: true, size: 17 });
}

function draw() {
  game.buttons = [];
  drawBackground();
  drawHeader();
  drawPanel(0);
  drawPanel(1);
  drawSpine();
  drawFooter();
  if (game.state === 'title') drawTitle();
  else if (game.state === 'complete') drawComplete();
  else if (game.state === 'timeup') drawTimeUp();
  else if (game.state === 'pause') drawPause();
}

// ------------------------------------------------------------------- input ---
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function pressButton(id) {
  sfx.click();
  if (id.startsWith('level:')) {
    const level = Number(id.slice(6));
    if (game.state === 'title') { game.level = level; startLevel(level); }
    else if (level !== game.level) startLevel(level);
  } else if (id === 'start') startLevel(game.level);
  else if (id === 'hint') useHint();
  else if (id === 'restart' || id === 'retry' || id === 'replay') {
    game.score = game.totalScoreAtLevelStart;
    startLevel(game.level, true);
  } else if (id === 'next') startLevel(game.level + 1, true);
  else if (id === 'again') startLevel(0);
  else if (id === 'pause') {
    if (game.state === 'play') game.state = 'pause';
    else if (game.state === 'pause') game.state = 'play';
  } else if (id === 'sound') setMuted(!isMuted());
  else if (id === 'reveal') game.reveal = !game.reveal;
  else if (id === 'title') { game.state = 'title'; game.reveal = false; }
}

canvas.addEventListener('pointermove', (event) => {
  game.mouse = toLogical(event);
  // The ring follows the mouse inside a panel, so keyboard and mouse share
  // one visible cursor.
  for (let panel = 0; panel < 2; panel++) {
    const x = game.mouse.x - PANEL_X[panel], y = game.mouse.y - PANEL_Y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H && game.state === 'play') {
      game.cursor = { panel, x, y, visible: true };
    }
  }
});

canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  const p = toLogical(event);
  game.mouse = p;
  // Buttons first (overlay buttons are pushed last, so search in reverse).
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  if (game.state !== 'play') return;
  for (let panel = 0; panel < 2; panel++) {
    const x = p.x - PANEL_X[panel], y = p.y - PANEL_Y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) {
      game.cursor = { panel, x, y, visible: true };
      markAt(panel, x, y);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const step = event.shiftKey ? 4 : 16;
  const cur = game.cursor;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  unlockAudio();
  if (key === 'arrowleft' || key === 'a') { cur.x = Math.max(8, cur.x - step); cur.visible = true; }
  else if (key === 'arrowright' || key === 'd') { cur.x = Math.min(PANEL_W - 8, cur.x + step); cur.visible = true; }
  else if (key === 'arrowup' || key === 'w') { cur.y = Math.max(8, cur.y - step); cur.visible = true; }
  else if (key === 'arrowdown' || key === 's') { cur.y = Math.min(PANEL_H - 8, cur.y + step); cur.visible = true; }
  else if (key === 'tab') { event.preventDefault(); cur.panel = 1 - cur.panel; cur.visible = true; }
  else if (key === 'enter' || key === ' ') {
    if (game.state === 'title') startLevel(game.level);
    else if (game.state === 'complete') pressButton(game.level < SCENES.length - 1 ? 'next' : 'again');
    else if (game.state === 'timeup') pressButton('retry');
    else if (game.state === 'pause') game.state = 'play';
    else { cur.visible = true; markAt(cur.panel, cur.x, cur.y); }
  }
  else if (key === 'h') useHint();
  else if (key === 'r') pressButton('restart');
  else if (key === 'p' || key === 'escape') pressButton('pause');
  else if (key === 'm') setMuted(!isMuted());
  else if (['1', '2', '3'].includes(key)) startLevel(Number(key) - 1);
});

// -------------------------------------------------------------------- loop ---
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) applyShotState();
else { game.level = 0; game.state = 'title'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    game.elapsed += dt;
    if (game.state === 'play') {
      game.timeLeft -= dt;
      if (game.timeLeft <= 0) {
        game.timeLeft = 0;
        game.state = 'timeup';
        sfx.lose();
        announce(`Time up. You found ${game.found.size} of ${scene().diffs.length}.`);
      }
    }
    game.wrong = game.wrong.filter((w) => game.elapsed - w.at < 1);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
