'use strict';
// ============ core runtime ============
const $ = id => document.getElementById(id);
const G = { t: 0, scene: null, cam: { x: 0, y: 0 }, ents: [], props: [], player: null, control: false, waits: [], parts: [], flags: {}, shake: 0, fx: { tear: 0, tearBase: 0, flash: 0, ab: 0, red: 0, tint: [1, 1, 1] }, dlg: null, choice: null, triggers: [], camTarget: null, sdat: false };
const NAMES = { shinji: 'SHINJI IKARI', rei: 'REI AYANAMI', asuka: 'ASUKA LANGLEY SORYU', misato: 'MISATO KATSURAGI', gendo: 'GENDO IKARI', toji: 'TOJI SUZUHARA', kensuke: 'KENSUKE AIDA', ritsuko: 'RITSUKO AKAGI', rec: 'RECORDED MESSAGE', ops: 'NERV OPERATIONS', fuyutsuki: 'KOZO FUYUTSUKI' };
const NCOL = { shinji: '#9fb8ff', rei: '#a8d8ff', asuka: '#ff6a3a', misato: '#c79bff', gendo: '#ff8a2a', toji: '#d8d8d8', kensuke: '#d8b890', ritsuko: '#f0e08a', rec: '#7a8a94', ops: '#7cf060', fuyutsuki: '#b0b8c0' };
const SPR = {};
const sprites = id => SPR[id] || (SPR[id] = id === 'eva01' ? buildEva(EVA_PAL) : id === 'eva01rage' ? buildEva(EVA_PAL_RAGE) : id === 'eva00' ? buildEva(EVA00_PAL) : id === 'sachiel' ? buildSachiel() : id === 'car' ? carSprite() : id === 'gurney' ? gurneySprite() : buildHuman(id));
// user-supplied art pack (assets/): full-body cut-outs -> dithered world sprites + cropped dialogue portraits
const ART = { shinji: 'characters/shinji-ikari.png', rei: 'characters/rei-ayanami.png', asuka: 'characters/asuka-langley-sohryu.png', misato: 'characters/misato-katsuragi.png', gendo: 'characters/gendo-ikari.png', toji: 'characters/toji-suzuhara.png', kensuke: 'characters/kensuke-aida.png', ritsuko: 'characters/ritsuko-akagi.png', sachiel: 'angels/art/sachiel.png' };
// optional local art pack (not shipped): probe once, otherwise keep the built-in pixel sprites
fetch('../assets/manifest.json', { method: 'HEAD' }).then(r => r.ok && Object.entries(ART).forEach(([id, f]) => { const im = new Image(); im.onload = () => { SPR[id] = artSprite(im, id === 'sachiel' ? 56 : 48); }; im.src = '../assets/' + f; })).catch(() => {});
function artSprite(im, H) {
  // trim to the opaque bounding box
  const t = mk(im.width, im.height), tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(im, 0, 0);
  const img = tx.getImageData(0, 0, t.width, t.height), a = img.data, TW = t.width, TH = t.height;
  // opaque backdrop (some wiki art is on white): flood-fill from the border, clearing pixels close to the corner colour
  if (a[3] > 200) { const r0 = a[0], g0 = a[1], b0 = a[2], seen = new Uint8Array(TW * TH), st = [];
    for (let i = 0; i < TW; i++) st.push(i, (TH - 1) * TW + i); for (let j = 0; j < TH; j++) st.push(j * TW, j * TW + TW - 1);
    while (st.length) { const q = st.pop(); if (seen[q]) continue; seen[q] = 1; const o = q * 4; if (Math.abs(a[o] - r0) + Math.abs(a[o + 1] - g0) + Math.abs(a[o + 2] - b0) > 60) continue; a[o + 3] = 0;
      const x = q % TW; if (x > 0) st.push(q - 1); if (x < TW - 1) st.push(q + 1); if (q >= TW) st.push(q - TW); if (q < TW * (TH - 1)) st.push(q + TW); }
    tx.putImageData(img, 0, 0); }
  let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
  for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) if (a[(y * t.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, W = Math.max(4, Math.round(bw * H / bh));
  // cut-out puppet: the figure is sliced into head / torso / arm strips / legs, each pivoted and animated
  const src = mk(W * SS, H * SS), sx = src.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(t, x0, y0, bw, bh, 0, 0, W * SS, H * SS);
  const FW = W + 10, FH = H + 4, hH = Math.round(H * 0.17), tB = Math.round(H * 0.52), aw = Math.max(2, Math.round(W * 0.28));
  const pose = (ph, idle) => {
    const c = mk(FW * SS, FH * SS), x = c.getContext('2d'), s = Math.sin(ph * 6.283), cs = Math.cos(ph * 6.283);
    x.scale(SS, SS); x.imageSmoothingQuality = 'high';
    const bob = idle ? (s > 0.4 ? -0.5 : 0) : -Math.abs(cs) * 0.8, arm = idle ? s * 0.04 : s * 0.18, leg = idle ? 0 : s * 0.22, tilt = idle ? cs * 0.04 : s * 0.05;
    const piece = (qx, qy, qw, qh, px, py, ang, dy) => { x.save(); x.translate(5 + px, 2 + py + dy); x.rotate(ang); x.drawImage(src, qx * SS, qy * SS, qw * SS, qh * SS, qx - px, qy - py, qw, qh); x.restore(); };
    const hw = Math.floor(W / 2);
    piece(0, tB, hw, H - tB, W * 0.35, tB, leg, bob); piece(hw, tB, W - hw, H - tB, W * 0.65, tB, -leg, bob);
    piece(aw, hH, W - 2 * aw, tB - hH + 2, 0, 0, 0, bob);
    const ah = Math.min(H - hH, tB - hH + Math.round(H * 0.1));
    piece(0, hH, aw, ah, aw, hH + 1, arm, bob); piece(W - aw, hH, aw, ah, W - aw, hH + 1, -arm, bob);
    piece(0, 0, W, hH + 1, W / 2, hH, tilt, bob + (idle && s < -0.6 ? 0.5 : 0));
    // hard alpha (the shader reads partial alpha as emissive), then a dark outline so the figure reads against the glyphs
    const cx2 = c.getContext('2d'), d = cx2.getImageData(0, 0, c.width, c.height), q = d.data; for (let i = 3; i < q.length; i += 4) q[i] = q[i] > 110 ? 255 : 0; cx2.putImageData(d, 0, 0);
    const o = mk(c.width, c.height), ox = o.getContext('2d'); for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) ox.drawImage(c, u, v); ox.globalCompositeOperation = 'source-in'; ox.fillStyle = '#05070a'; ox.fillRect(0, 0, o.width, o.height); ox.globalCompositeOperation = 'source-over'; ox.drawImage(c, 0, 0); return o; };
  const walk = [0, 0.25, 0.5, 0.75].map(p => pose(p, false)), idle = [0, 0.25, 0.5, 0.75].map(p => pose(p, true));
  // portrait: head = top ~16% of the figure, centred on the opaque pixels in that band
  const hh = Math.round(bh * (H > 40 ? 0.3 : 0.16)); let hx0 = x1, hx1 = x0;
  for (let y = y0; y < y0 + hh; y++) for (let x = x0; x <= x1; x++) if (a[(y * t.width + x) * 4 + 3] > 40) { if (x < hx0) hx0 = x; if (x > hx1) hx1 = x; }
  const side = Math.max(hh, hx1 - hx0) * 1.15, cx = (hx0 + hx1) / 2, face = mk(192, 160), fx = face.getContext('2d'); fx.imageSmoothingQuality = 'high';
  fx.drawImage(t, cx - side / 2, y0 - side * 0.05, side, side * 20 / 24, 0, 0, 192, 160);
  return { down: walk, up: walk, idle, w: FW, h: FH, ss: SS, front: idle[0], face };
}

function carSprite() {
  const rows = ["......kkkkkkkkkk..............", "....kkbBBBBBBBBbkk............", "...kbBwwwwkwwwwwBbk...........", "..kbBwwwwwkwwwwwwBbkkkkkk.....", "kkbBBBBBBBBBBBBBBBBBBBBBbkkk..", "kyBBBBBBBBBBBBBBBBBBBBBBBBBrk.", "kbBBBBBBBBBBBBBBBBBBBBBBBBBbk.", "kkkkkkkkkkkkkkkkkkkkkkkkkkkkk.", "...kkkk..............kkkk.....", "...kddk..............kddk....."];
  const c = pixmap(rows, { k: K, b: '#1a3a8a', B: '#2a5ad8', w: '#9ac8e8', y: ['#fff8d0', 1], r: ['#ff3030', 1], d: '#3a3a3a' }, 30);
  return { down: [c, c, c, c], up: [c, c, c, c], w: 30, h: 10 };
}
function gurneySprite() {
  const r = sprites('reiplug').front, c = mk(30, 14), x = c.getContext('2d');
  x.fillStyle = '#8a9098'; x.fillRect(0, 8, 30, 2); x.fillStyle = '#d8dce4'; x.fillRect(1, 5, 28, 4); x.fillStyle = '#3a3a3a'; x.fillRect(2, 10, 1, 3); x.fillRect(27, 10, 1, 3);
  x.save(); x.translate(2, 6); x.rotate(-Math.PI / 2); x.drawImage(r, -12, 0, 12, 22); x.restore();
  x.fillStyle = '#f4f4f4'; x.fillRect(4, 3, 3, 2); x.fillStyle = '#b02020'; x.fillRect(12, 4, 2, 1);
  return { down: [c, c, c, c], up: [c, c, c, c], w: 30, h: 14 };
}

function ent(o) { const e = Object.assign({ x: 0, y: 0, dir: 'down', moving: false, anim: 0, visible: true, spr: 'shinji', solid: true, r: 5 }, o); G.ents.push(e); return e; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.random() * a.length | 0];

// ---------- timing & scripting ----------
const wait = s => new Promise(r => G.waits.push({ t: G.t + s, r }));
const until = f => new Promise(r => G.waits.push({ f, r }));
function walkTo(e, x, y, speed = 45) { return new Promise(r => { e.path = { x, y, speed, r }; }); }
function stepPath(e, dt) {
  const p = e.path; if (!p) return; const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
  if (d < 1) { e.x = p.x; e.y = p.y; e.moving = false; e.path = null; p.r(); return; }
  const s = Math.min(d, p.speed * dt); e.x += dx / d * s; e.y += dy / d * s; e.moving = true; e.dir = dy < -Math.abs(dx) * 0.5 ? 'up' : 'down'; e.flip = dx < -0.1; e.anim += dt;
}

// ---------- UI ----------
function drawFace(id) {
  const f = $('face'), x = f.getContext('2d'); x.clearRect(0, 0, 192, 160);
  const s = SPR[id] || (CAST[id] ? sprites(id) : null);
  $('dlg').classList.toggle('noface', !s); if (s) s.face ? x.drawImage(s.face, 0, 0) : (x.imageSmoothingEnabled = false, x.drawImage(s.front, 0, 0, 12, 10, 0, 0, 192, 160));
}
function say(who, text, o = {}) {
  return new Promise(res => {
    $('dlg').hidden = false; $('dlg').classList.toggle('thought', !!o.thought);
    $('who').textContent = o.thought ? '' : (NAMES[who] || who.toUpperCase()); $('who').style.color = NCOL[who] || '#aaa';
    drawFace(who); $('txt').textContent = ''; $('more').hidden = true;
    G.dlg = { text, i: 0, res, auto: o.auto };
  });
}
function choose(opts) {
  return new Promise(res => { const el = $('choices'); el.innerHTML = ''; el.hidden = false; opts.forEach((t, i) => { const d = document.createElement('div'); d.textContent = t; el.appendChild(d); }); G.choice = { n: opts.length, i: 0, res }; renderChoice(); });
}
function renderChoice() { [...$('choices').children].forEach((d, i) => d.classList.toggle('sel', i === G.choice.i)); }
function loc(title, sub = '', secs = 4) { const l = $('loc'); l.innerHTML = `${title}<small>${sub}</small>`; l.classList.add('on'); setTimeout(() => l.classList.remove('on'), secs * 1000); }
function objective(t) { $('obj').innerHTML = t ? `<b>▶</b>${t}` : ''; }
let radioTimer = 0;
function radio(who, text, secs = 3.5) { const r = $('radio'); r.hidden = false; r.querySelector('b').textContent = NAMES[who] || who; r.querySelector('b').style.color = NCOL[who] || ''; r.querySelector('span').textContent = text; radioTimer = secs; }
async function card(html, secs) { const c = $('card'); c.innerHTML = html; c.hidden = false; $('fade').style.opacity = 0; await wait(secs); c.hidden = true; }
async function fadeOut(s = 0.9) { $('fade').style.transition = `opacity ${s}s`; $('fade').style.opacity = 1; await wait(s); }
async function fadeIn(s = 0.9) { $('fade').style.transition = `opacity ${s}s`; $('fade').style.opacity = 0; await wait(s * 0.5); }
let intrT = 0;
function intrude(text, secs = 1.4, red = false) { const e = $('intr'); e.innerHTML = text; e.classList.add('on'); e.classList.toggle('red', red); intrT = secs; G.fx.tear = Math.max(G.fx.tear, 0.7); G.fx.ab = 1; }
async function litany(text, n, gap) { for (let i = 0; i < n; i++) { intrude(text, gap * 0.8); A.sfx('heart'); await wait(gap); gap = Math.max(0.25, gap * 0.82); } }
function prompt(t, secs = 2) { const a = $('alert'); a.textContent = t; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); clearTimeout(prompt.t); prompt.t = setTimeout(() => a.classList.remove('on'), secs * 1000); }
function shake(a) { G.shake = Math.max(G.shake, a); }
function burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (o.speed || 40) * (0.3 + Math.random()); G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0), life: 0, max: (o.life || 0.8) * (0.5 + Math.random()), col: o.col || '#fff', em: o.em !== false, g: o.g ?? 60, sz: o.sz || 1, env: o.env }); } }

// ---------- scene loading ----------
async function go(name) {
  if (G.scene) await fadeOut();
  G.ents = []; G.props = []; G.triggers = []; G.parts = []; G.player = null; G.control = false; G.camTarget = null;
  objective(''); $('hint').textContent = ''; $('hud').hidden = true; $('ctrl').hidden = true; $('radio').hidden = true;
  const s = SCENES[name]; G.scene = s; G.sceneName = name;
  s.baked = s.map ? bakeMap(s.map) : null; s.W = s.map ? s.map[0].length * TS : VW; s.H = s.map ? s.map.length * TS : VH;
  s.setup && s.setup();
  snapCam();
  s.script && s.script();
}
function snapCam() { const t = G.camTarget || G.player; if (!t) return; G.cam.x = clamp(t.x - VW / 2, 0, Math.max(0, G.scene.W - VW)); G.cam.y = clamp(t.y - 20 - VH / 2, 0, Math.max(0, G.scene.H - VH)); }
function solidAt(px, py) {
  const s = G.scene; if (!s.map) return false; const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (ty < 0 || tx < 0 || ty >= s.map.length || tx >= s.map[0].length) return true;
  if (SOLID.has(s.map[ty][tx])) return true;
  for (const p of G.props) if (p.solid && px > p.x - 2 && px < p.x + (p.w || 14) + 2 && py > p.y - 6 && py < p.y + 2) return true;
  for (const e of G.ents) if (e !== G.player && e.solid && e.visible && Math.abs(px - e.x) < 6 && Math.abs(py - e.y) < 4) return true;
  return false;
}
function tryMove(e, dx, dy) {
  const box = (x, y) => solidAt(x - 4, y) || solidAt(x + 4, y) || solidAt(x - 4, y - 3) || solidAt(x + 4, y - 3);
  if (!box(e.x + dx, e.y)) e.x += dx; if (!box(e.x, e.y + dy)) e.y += dy;
}

// ============ main loop ============
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  update(dt); render(); clearHits();
  requestAnimationFrame(frame);
}
function update(dt) {
  for (let i = G.waits.length - 1; i >= 0; i--) { const w = G.waits[i]; if ((w.t !== undefined && G.t >= w.t) || (w.f && w.f())) { G.waits.splice(i, 1); w.r(); } }
  const adv = pressed(' ', 'e', 'enter', 'pointer', 'j');
  if (G.dlg) {
    const d = G.dlg, before = d.i | 0; d.i = Math.min(d.text.length, d.i + dt * 48);
    if ((d.i | 0) !== before && (d.i | 0) % 3 === 0) A.sfx('tick');
    $('txt').textContent = d.text.slice(0, d.i | 0); $('more').hidden = d.i < d.text.length;
    if (adv) { if (d.i < d.text.length) d.i = d.text.length; else { G.dlg = null; $('dlg').hidden = true; d.res(); } }
  } else if (G.choice) {
    const c = G.choice;
    if (pressed('arrowdown', 's')) { c.i = (c.i + 1) % c.n; renderChoice(); A.sfx('blip'); }
    if (pressed('arrowup', 'w')) { c.i = (c.i + c.n - 1) % c.n; renderChoice(); A.sfx('blip'); }
    for (let k = 1; k <= c.n; k++) if (pressed(String(k))) { c.i = k - 1; G.choice = null; $('choices').hidden = true; c.res(c.i); return; }
    if (pressed('enter', ' ', 'e')) { G.choice = null; $('choices').hidden = true; c.res(c.i); }
  }
  const s = G.scene; if (!s) return;
  const p = G.player;
  if (p && G.control && !G.dlg && !G.choice && !s.customControl) {
    let dx = (held('d', 'arrowright') - held('a', 'arrowleft')), dy = (held('s', 'arrowdown') - held('w', 'arrowup'));
    const m = Math.hypot(dx, dy); p.moving = m > 0;
    if (m) { const sp = (p.speed || 52) * dt / m; tryMove(p, dx * sp, dy * sp); p.anim += dt; p.dir = dy < 0 ? 'up' : 'down'; if (dx) p.flip = dx < 0; }
    // interaction
    let best = null, bd = 22; for (const o of [...G.ents, ...G.props]) if (o.onUse && o !== p && o.visible !== false) { const d = Math.hypot(o.x + (o.w || 0) / 2 - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } }
    $('hint').innerHTML = best ? `<kbd>E</kbd>${best.label || 'Examine'}` : '';
    if (best && pressed('e', ' ', 'enter')) { $('hint').innerHTML = ''; G.control = false; p.moving = false; best.onUse().then(() => { G.control = true; }); }
    for (const tr of G.triggers) if (!tr.done && tr.test(p)) { tr.done = true; G.control = false; p.moving = false; $('hint').innerHTML = ''; tr.run().then(() => { G.control = true; }); break; }
    if (pressed('q')) toggleSdat();
  } else if (p && !p.path) p.moving = false;
  for (const e of G.ents) stepPath(e, dt);
  s.update && s.update(dt);
  // camera
  const t = G.camTarget || p;
  if (t) { const tx = clamp(t.x - VW / 2, 0, Math.max(0, s.W - VW)), ty = clamp(t.y - 20 - VH / 2, 0, Math.max(0, s.H - VH)); G.cam.x = lerp(G.cam.x, tx, 1 - Math.exp(-dt * 4)); G.cam.y = lerp(G.cam.y, ty, 1 - Math.exp(-dt * 4)); }
  // fx decay
  const f = G.fx; f.tear = Math.max(f.tearBase, f.tear - dt * 1.6); f.flash = Math.max(0, f.flash - dt * 1.8); f.ab = Math.max(0, f.ab - dt * 2); G.shake = Math.max(0, G.shake - dt * 12);
  if (intrT > 0) { intrT -= dt; $('intr').style.opacity = Math.random() < 0.15 ? 0.3 : 1; if (intrT <= 0) { $('intr').classList.remove('on'); $('intr').style.opacity = ''; } }
  if (radioTimer > 0) { radioTimer -= dt; if (radioTimer <= 0) $('radio').hidden = true; }
  for (let i = G.parts.length - 1; i >= 0; i--) { const q = G.parts[i]; q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; if (q.life > q.max) G.parts.splice(i, 1); }
}
function toggleSdat() {
  G.sdat = !G.sdat; A.cicadas(!G.sdat && G.scene.cicadas);
  if (G.sdat) { objective('SDAT ▶ TRACK 25'); if (!G.flags.sdatTalk) { G.flags.sdatTalk = 1; G.control = false; say('shinji', 'Track 25. Then 26. Then 25 again. As long as it plays, nobody can ask me for anything.', { thought: true }).then(() => G.control = true); } }
  else objective(G.scene.obj || '');
}

// ---------- rendering ----------
function light(x, y, r, c, i) { if (x < -r || y < -r || x > VW + r || y > VH + r) return; const g = litX.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${i})`); g.addColorStop(1, 'rgba(0,0,0,0)'); litX.fillStyle = g; litX.fillRect(x - r, y - r, r * 2, r * 2); }
function drawEnt(x, e, cam) {
  if (!e.visible) return; const S = sprites(e.spr); const set = S[e.dir] || S.down;
  const fr = e.moving ? (Math.floor(e.anim * (e.fps || 8)) % 4) : 0; let img = !e.moving && S.idle ? S.idle[Math.floor((G.t + e.x * 0.01) * 2.5) % 4] : set[fr];
  const w = S.w, h = S.h; let X = Math.round(e.x - w / 2 - cam.x), Y = Math.round(e.y - h - cam.y + (e.bob || 0));
  const k = S.ss || 1; if (e.rise) { const vis = Math.round(h * (1 - e.rise)); if (vis <= 0) return; x.drawImage(img, 0, 0, w * k, vis * k, X, Y + h - vis, w, vis); return; }
  if (e.flip && e.flipOK) { x.save(); x.translate(X + w, Y); x.scale(-1, 1); x.drawImage(img, 0, 0, w, h); x.restore(); } else x.drawImage(img, X, Y, w, h);
  if (e.blood) { x.fillStyle = '#c01818'; x.fillRect(X + 1, Y + 13, 2, 2); }
}
function render() {
  const s = G.scene; if (!s) return;
  const cam = { x: Math.round(G.cam.x) + Math.round((Math.random() - 0.5) * G.shake), y: Math.round(G.cam.y) + Math.round((Math.random() - 0.5) * G.shake) };
  envX.globalCompositeOperation = 'source-over'; envX.fillStyle = s.bg || '#000'; envX.fillRect(0, 0, VW, VH);
  if (s.baked) envX.drawImage(s.baked, -cam.x, -cam.y);
  if (s.liquids) s.liquids.forEach(([ch, col]) => drawLiquid(envX, s.map, cam, G.t, ch, col));
  s.drawUnder && s.drawUnder(envX, cam);
  // soft contact shadows for everyone standing in the world
  for (const e of G.ents) if (e.visible && !e.noShadow && !e.rise) { const w = sprites(e.spr).w; envX.fillStyle = 'rgba(0,0,0,.5)'; envX.beginPath(); envX.ellipse(e.x - cam.x, e.y - cam.y, w * 0.45, w * 0.16, 0, 0, 6.28); envX.fill(); }
  [...G.props].sort((a, b) => a.y - b.y).forEach(p => p.k && PROPS[p.k] && PROPS[p.k](envX, p, cam));
  s.drawEnv && s.drawEnv(envX, cam);
  for (const q of G.parts) if (q.env) { envX.fillStyle = q.col; envX.fillRect(q.x - cam.x, q.y - cam.y, q.sz, q.sz); }
  // light
  litX.globalCompositeOperation = 'source-over'; const am = s.ambient || [0.3, 0.3, 0.3]; litX.fillStyle = `rgb(${am[0] * 255 | 0},${am[1] * 255 | 0},${am[2] * 255 | 0})`; litX.fillRect(0, 0, VW, VH);
  s.drawSky && s.drawSky(litX, cam);
  litX.globalCompositeOperation = 'lighter';
  (s.lights || []).forEach(l => light(l.x - cam.x, l.y - cam.y, l.r * (l.fl ? 0.9 + 0.1 * Math.sin(G.t * 23 + l.x) : 1), l.c, l.i * (l.on === false ? 0 : 1)));
  for (const e of G.ents) if (e.visible && e.light) { const L = e.light; light(e.x - cam.x, e.y - cam.y - (L.dy ?? 12), L.r, L.c, L.i); }
  for (const q of G.parts) if (q.em && q.sz > 1) light(q.x - cam.x, q.y - cam.y, 10, [255, 160, 80], 0.3 * (1 - q.life / q.max));
  s.drawLight && s.drawLight(litX, cam);
  // sprites
  sprX.clearRect(0, 0, VW, VH);
  s.drawBehind && s.drawBehind(sprX, cam);
  [...G.ents].sort((a, b) => a.y - b.y).forEach(e => drawEnt(sprX, e, cam));
  s.drawSpr && s.drawSpr(sprX, cam);
  for (const q of G.parts) if (!q.env) { sprX.globalAlpha = q.em ? 0.78 : 1; sprX.fillStyle = q.col; sprX.fillRect(Math.round(q.x - cam.x), Math.round(q.y - cam.y), q.sz, q.sz); }
  sprX.globalAlpha = 1;
  R.present(Object.assign({ t: G.t, dither: s.dither, sat: s.sat, sub: [G.cam.x - Math.round(G.cam.x), G.cam.y - Math.round(G.cam.y)] }, G.fx));
}

// ============ SCENES ============
const SCENES = {};
const NIGHT_WINDOWS = rows => { const L = []; rows.forEach((r, ty) => [...r].forEach((ch, tx) => { if (ch === 'W' && hash(tx * 16, ty * 16, 7) > 0.35) L.push({ x: tx * 16 + 8, y: ty * 16 + 10, r: 22, c: [255, 190, 110], i: 0.35 }); if (ch === 'G') L.push({ x: tx * 16 + 8, y: ty * 16 + 9, r: 40, c: [255, 140, 50], i: 0.5, on: false, gendo: 1 }); })); return L; };

// ---------- 1. Tokyo-3 outskirts at dusk ----------
SCENES.street = {
  map: ["########################################", "########################################", "FFWFFWFFFFWFFWFFFFFFWFFWFFFFWFFWFFFFFWFF", "FFWFFWFFFFWFFWFFFFFFWFFWFFFFWFFWFFFFFWFF", "ssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssss", "ssssssssssssssssssssssssssssssssssssssss", "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr", "llllllllllllllllllllllllllllllllllllllll", "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr", "ssssssssssssssssssssssssssssssssssssssss", "ffffsssssssssfffffffffffffffffffffffffff", "ggggSSSSSSSSSggggggggggggggggggggggggggg", "ggggggSSSSSSSSSggggggggggggggggggggggggg", "ggggggggSSSSSSSSSggggggggggggggggggggggg", "ggggggggggSSSSSSSSSggggggggggggggggggggg", "ggggggggggggSSSSSSSSSggggggggggggggggggg", "ggggggggggggggSSSSSSSSSggggggggggggggggg", "~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~", "~~~~~~~~cccccccccccccccc~~~~~~~~~~~~~~~~", "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~"],
  ambient: [0.15, 0.2, 0.27], liquids: [['~', [90, 170, 180]]], cicadas: true, obj: 'Find the woman from the photo. She said she would pick me up.',
  setup() {
    const s = this; s.lights = NIGHT_WINDOWS(s.map);
    G.player = ent({ id: 'shinji', spr: 'shinji', x: 13 * 16, y: 21 * 16 + 4, dir: 'up', light: { r: 56, c: [255, 150, 70], i: 0.75 } });
    G.props.push({ k: 'phone', x: 11 * 16, y: 20 * 16 + 10, w: 14, solid: true, label: 'Payphone', onUse: () => say('shinji', 'The receiver is still warm from my hand. Nobody on the other end. ...There never is.', { thought: true }) });
    G.props.push({ k: 'vending', x: 150, y: 76, w: 16, solid: true, label: 'Vending machine', onUse: () => say('shinji', 'Out of order. The whole city was evacuated, and I am the only one who did not get the message.', { thought: true }) });
    G.props.push({ k: 'sign', x: 250, y: 76, w: 14, solid: true, label: 'Evacuation sign', onUse: () => say('shinji', '"Tokyo-3 Emergency Shelter, 400m." A city with shelters under every street. Somebody built this place expecting it to be destroyed.', { thought: true }) });
    G.props.push({ k: 'bench', x: 340, y: 204, w: 24, solid: true, label: 'Bench', onUse: () => say('shinji', 'Cicadas. It is always summer now.', { thought: true }) });
    for (let k = 0; k < 6; k++) s.lights.push({ x: 40 + k * 120, y: 23 * 16, r: 110, c: [70, 190, 200], i: 0.4 });
    [2, 11, 25, 36].forEach(tx => s.lights.push({ x: tx * 16 + 40, y: 13 * 16 - 10, r: 60, c: [150, 180, 220], i: 0.3, fl: tx === 25 }));
    
    // an elevated expressway crosses above the lakeside stairs
    [2, 11, 25, 36].forEach(tx => G.props.push({ k: 'pillar', x: tx * 16, y: 19 * 16 + 4, w: 26, h: 200, solid: true }));
    [[3, 20, 9], [25, 20, 12], [30, 21, 8], [36, 20, 14], [6, 22, 7], [33, 23, 10]].forEach(([tx, ty, r]) => G.props.push({ k: 'rock', x: tx * 16, y: ty * 16 + 8, r }));
    s.poles = []; for (let k = 0; k < 8; k++) { s.poles.push({ x: 20 + k * 92, y: 78 }); s.poles.push({ x: 60 + k * 92, y: 206 }); }
    s.poles.forEach(p => G.props.push({ k: 'pole', x: p.x, y: p.y, w: 4, solid: true }));
    s.lights.push({ x: 158, y: 66, r: 46, c: [150, 200, 255], i: 0.32, fl: 1 }, { x: 11 * 16 + 7, y: 20 * 16 - 6, r: 40, c: [120, 255, 190], i: 0.45 });
    
    G.triggers.push({ test: p => p.x > 21 * 16, run: reiGhost });
    G.triggers.push({ test: p => p.x > 29 * 16, run: angelArrives });
    G.triggers.push({ test: p => p.y > 21 * 16 + 8, run: () => say('shinji', 'The water swallowed the old city. Hakone, Odawara... people say the names like they are talking about the weather.', { thought: true }) });
  },
  drawSky(l, cam) { const w = l.createLinearGradient(0, 16 * 16 - cam.y, 0, 23 * 16 - cam.y); w.addColorStop(0, 'rgba(0,0,0,0)'); w.addColorStop(1, 'rgba(60,170,180,.5)'); l.fillStyle = w; l.fillRect(0, 0, VW, VH); const g = l.createLinearGradient(0, -cam.y, VW * 0.4, VH - cam.y); g.addColorStop(0, 'rgba(255,120,60,.42)'); g.addColorStop(0.5, 'rgba(120,60,90,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(0, 0, VW, VH); },
  drawEnv(x, cam) {
    { const y0 = 13 * 16 - 60 - cam.y; const g = x.createLinearGradient(0, y0, 0, y0 + 40); g.addColorStop(0, '#3a444c'); g.addColorStop(0.3, '#8a969e'); g.addColorStop(0.35, '#222a30'); g.addColorStop(1, '#0a0e12'); x.fillStyle = g; x.fillRect(0, y0, VW, 40); x.fillStyle = '#c8d0d6'; x.fillRect(0, y0 + 11, VW, 1); }
    // power lines: the city's nervous system
    x.strokeStyle = 'rgba(8,10,14,.95)'; x.lineWidth = 1;
    for (const row of [78, 206]) { const ps = this.poles.filter(p => p.y === row); for (let i = 0; i < ps.length - 1; i++) for (const off of [70, 64, 62]) { const a = ps[i], b = ps[i + 1]; x.beginPath(); x.moveTo(a.x - cam.x + 1, a.y - off - cam.y); x.quadraticCurveTo((a.x + b.x) / 2 - cam.x, (a.y - off) - cam.y + 9, b.x - cam.x + 1, b.y - off - cam.y); x.stroke(); } }
    if (this.sachiel > 0) { const S = sprites('sachiel').down[0]; x.globalAlpha = Math.min(1, this.sachiel) * 0.95; x.filter = 'brightness(0.35)'; x.drawImage(S, this.sx - cam.x, -70 - cam.y, 40 * 3, 45 * 3); x.filter = 'none'; x.globalAlpha = 1; }
  },
  update(dt) { if (this.sachiel > 0) this.sx -= dt * 14; },
  async script() {
    A.cicadas(true); A.choir([146.8, 174.6, 220, 261.6, 329.6], 0.1);
    await card('<div class="ep">EPISODE:1</div><div class="t">ANGEL ATTACK</div><div class="jp">使徒、襲来</div>', 3.4);
    await fadeIn(1.4); loc('Tokyo-3 · Outskirts', 'A.D. 2015 · Day 1');
    for (let i = 0; i < 3; i++) { A.sfx('phone'); await wait(0.9); }
    await say('rec', 'Due to the special state of emergency declared today, all regular lines are currently unavailable.');
    await say('shinji', "...It's no use.", { thought: true });
    await card('<div class="q">Three years without a letter.<br>Then one sheet of paper, one word:<br><br><span style="font-size:3em">COME.</span><br><br>— IKARI GENDO</div>', 3.4);
    await say('shinji', 'And a photo from a stranger. "I will come pick you up, Shinji! Wait for me ♥ — Misato." There is an arrow pointing at her chest. What kind of adult writes that?', { thought: true });
    await say('shinji', 'I should not have come. I knew I should not have come.', { thought: true });
    objective(this.obj); G.control = true;
  },
};
async function reiGhost() {
  const s = G.scene; const r = ent({ id: 'reighost', spr: 'rei', x: 31 * 16, y: 12 * 16 + 10, solid: false, noShadow: true });
  A.sfx('field'); G.fx.tear = 0.4;
  for (let i = 0; i < 18; i++) { r.visible = Math.random() > 0.3; await wait(0.07); }
  r.visible = true; await wait(1.1);
  burst(r.x, r.y - 30, 14, { col: '#d0d8e0', speed: 70, g: -20, life: 1.2, em: false, sz: 2 }); A.sfx('slash', 0.4);
  r.visible = false; G.ents.splice(G.ents.indexOf(r), 1);
  await say('shinji', '...?');
  }
async function angelArrives() {
  const s = G.scene; s.sachiel = 0.01; s.sx = G.cam.x + VW * 0.75; A.cicadas(false); A.siren(true);
  shake(6); A.sfx('step'); await wait(0.7); shake(8); A.sfx('step');
  for (let i = 0; i < 40; i++) { s.sachiel = Math.min(1, s.sachiel + 0.05); await wait(0.03); }
  $('alert').textContent = 'ANGEL DETECTED'; $('alert').classList.add('on'); setTimeout(() => $('alert').classList.remove('on'), 3000);
  await say('shinji', 'What... is that?');
  for (let i = 0; i < 3; i++) { shake(10); A.sfx('boom', 0.6); G.fx.flash = 0.5; G.fx.tint = [1, 0.6, 0.3]; burst(G.cam.x + 100 + i * 120, 10 + G.cam.y, 30, { col: '#ffb060', speed: 90, life: 0.9 }); await wait(0.6); }
  A.sfx('roar'); G.fx.tear = 1;
  const car = ent({ id: 'car', spr: 'car', x: G.cam.x + VW + 40, y: 9 * 16 + 6, solid: false, light: { r: 60, c: [255, 240, 200], i: 0.6, dy: 4 } });
  A.sfx('slash', 0.8); await walkTo(car, G.player.x + 10, 9 * 16 + 6, 260); shake(4);
  const m = ent({ id: 'misato', spr: 'misato', x: car.x + 4, y: car.y + 14, dir: 'down' });
  await say('misato', "Sorry I'm late! You're Shinji Ikari, right? Get in, get in!");
  await say('shinji', 'Ms. Katsuragi...?');
  await say('misato', "Misato's fine! Hold on to something. ...Ugh, if they scratch this car I'm still paying for it...");
  A.siren(false); go('cage');
}

// ---------- 2. NERV HQ · Cage 7 ----------
SCENES.cage = {
  map: ["########################", "########################", "FFFFFFFFFFFGGFFFFFFFFFFF", "FFFFFFFFFFFFFFFFFFFFFFFF", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLLLLLLLLLLL", "LL====================LL", "LL====================LL", "LLLLLLLLLLL==LLLLLLLLLLL", "LLLLLLLLLLL==LLLLLLLLLLL", "LLLLLLLLLLL==LLLLLLLLLLL", "LLLLLLLLLLL==LLLLLLLLLLL", "LLLLLLLLLLL==LLLLLLLLLLL", "hhhhhhhhhhhhhhhhhhhhhhhh", "mmmmmmmmmmmmmmmmmmmmmmmm", "mmmmmmmmmmmmmmmmmmmmmmmm"],
  ambient: [0.03, 0.035, 0.05], liquids: [['L', [255, 120, 60]]], bg: '#000', sat: 0.4,
  setup() {
    const s = this; s.lit = 0; s.lights = NIGHT_WINDOWS(s.map); s.hand = 0;
    G.player = ent({ id: 'shinji', spr: 'shinji', x: 12 * 16, y: 20 * 16 + 8, dir: 'up', light: { r: 46, c: [255, 220, 180], i: 0.4 } });
    s.misato = ent({ id: 'misato', spr: 'misato', x: 12 * 16 + 18, y: 20 * 16 + 12, dir: 'up' });
    [[4, 12, 190], [20, 12, 190], [7, 4, 120], [17, 4, 120]].forEach(([tx, ty, h]) => G.props.push({ k: 'pillar', x: tx * 16, y: ty * 16, w: 22, h }));
    s.ritsuko = ent({ id: 'ritsuko', spr: 'ritsuko', x: 7 * 16, y: 13 * 16 + 6, dir: 'down', visible: false });
    s.gendo = ent({ id: 'gendo', spr: 'gendo', x: 12 * 16, y: 2 * 16 + 13, dir: 'down', visible: false, solid: false, noShadow: true });
    G.triggers.push({ test: p => p.y < 14 * 16, run: cageReveal });
    G.camTarget = null;
  },
  drawBehind(x, cam) {
    // Unit-01, waist-deep in LCL. The thing his mother is inside of.
    const cx = 12 * 16 - cam.x, top = 3 * 16 - 8 - cam.y, lit = this.lit;
    this.head = this.head || [evaHeadArt(false), evaHeadArt(true)];
    x.save();
    x.drawImage(this.head[lit > 0.5 ? 1 : 0], Math.round(cx - 42), Math.round(top + 10), 84, 130);
    if (this.hand > 0) { const hx = G.player.x - cam.x - 30, hy = 12 * 16 - cam.y + 30 - this.hand * 90; x.fillStyle = '#5a3a8a'; x.fillRect(hx, hy, 60, 90); x.fillStyle = '#8a64c8'; for (let f = 0; f < 4; f++) x.fillRect(hx + 2 + f * 15, hy - 26, 11, 30); x.fillStyle = '#2a1a48'; x.fillRect(hx, hy + 40, 60, 4); }
    x.restore();
  },
  drawSpr(x, cam) { if (this.gurney) { const S = sprites('gurney').down[0]; x.drawImage(S, Math.round(this.gurney.x - cam.x - 15), Math.round(this.gurney.y - cam.y - 14)); } },
  update(dt) { this.lights.forEach(l => { if (l.gendo) l.on = G.flags.gendoOn; }); },
  async script() {
    A.cicadas(false); A.choir([73.4, 87.3, 110, 130.8], 0.08);
    await fadeIn(1.2); loc('NERV Headquarters · GeoFront', 'Cage 7 · Unit-01', 3.5);
    objective('Follow Misato onto the bridge.'); G.control = true;
  },
};
async function cageReveal() {
  const s = G.scene; const p = G.player;
  await say('misato', "Careful, it's dark. Stay on the bridge. The coolant's not water.");
  await say('shinji', 'It smells like... blood.', { thought: true });
  for (let i = 0; i < 4; i++) { A.sfx('clang'); s.lights.push({ x: (4 + i * 5) * 16, y: 4 * 16, r: 120, c: [160, 190, 230], i: 0.35 }); s.ambient = [0.06 + i * 0.025, 0.08 + i * 0.03, 0.11 + i * 0.035]; shake(3); await wait(0.45); }
  s.lit = 1; s.lights.push({ x: 12 * 16, y: 11 * 16, r: 140, c: [255, 110, 50], i: 0.25 }, { x: 12 * 16, y: 6 * 16, r: 80, c: [255, 170, 100], i: 0.5 }); G.fx.flash = 0.6; G.fx.tint = [1, 1, 1];
  G.camTarget = { x: 12 * 16, y: 8 * 16 }; A.choir([110, 130.8, 164.8, 220], 0.14);
  await wait(1.2);
  await say('shinji', "A face...! It's a giant robot?");
  s.ritsuko.visible = true; await walkTo(s.ritsuko, 10 * 16, 13 * 16, 50);
  await say('ritsuko', "It is not a robot. It's the ultimate multipurpose humanoid decisive weapon. The artificial human, Evangelion. Unit-01.");
  await say('ritsuko', 'Built in secret. Mankind\'s last hope.');
  await say('shinji', "Is this... part of my father's work?");
  G.flags.gendoOn = 1; s.gendo.visible = true; A.sfx('clang', 0.5); G.camTarget = { x: 12 * 16, y: 5 * 16 };
  await say('gendo', 'Correct.');
  await say('gendo', "It's been a while.");
  await say('shinji', 'Father...');
  intrude('FATHER', 0.9);
  await say('gendo', 'We are moving out.');
  await say('misato', "Moving out? Unit-00 is still in cryostasis. Wait, you can't mean Unit-01. Who would even pilot it?");
  await say('gendo', 'Shinji. You will pilot it.');
  await say('shinji', 'Why me? You sent me away. Three years and not one word. And you only called me here because you need something?');
  await say('gendo', 'I called you because there was a use for you.');
  intrude('A USE FOR YOU', 1.6, true); A.sfx('heart');
  await say('shinji', "I can't! I've never even seen this thing before! There's no way I can do it!");
  await say('gendo', 'You will be instructed. Get in it, or leave.');
  const c = await choose(['"...I\'ll pilot it."', '"I can\'t. I won\'t."']);
  G.flags.refused = c === 1;
  if (c === 1) {
    await say('gendo', 'Then go home.');
    await say('gendo', 'Fuyutsuki. Wake Rei.');
    await say('gendo', 'Rei. The spare is unusable. You will go.');
    await say('rei', 'Yes, sir.');
    s.gurney = { x: 2 * 16, y: 13 * 16 + 6 }; G.camTarget = G.player;
    await new Promise(res => { const tick = () => { s.gurney.x += 0.9; if (s.gurney.x < p.x - 34) requestAnimationFrame(tick); else res(); }; tick(); });
    await say('rei', '...', {});
    await say('shinji', '...', { thought: true });
  } else {
    await say('gendo', '...Good.');
    await say('shinji', 'He didn\'t look at me.', { thought: true });
    s.gurney = { x: 2 * 16, y: 13 * 16 + 6 }; G.camTarget = G.player;
    await new Promise(res => { const tick = () => { s.gurney.x += 0.9; if (s.gurney.x < p.x - 34) requestAnimationFrame(tick); else res(); }; tick(); });
    await say('ritsuko', 'Take her back. She won\'t be needed.');
    await say('rei', '...Yes.');
  }
  // the Angel hits the GeoFront. Unit-01 moves on its own.
  shake(14); A.sfx('boom'); G.fx.tear = 1; G.fx.flash = 0.4;
  for (let i = 0; i < 20; i++) burst(p.x - 40 + Math.random() * 80, p.y - 120, 1, { col: '#e8e8f0', speed: 10, g: 300, life: 0.8, em: false, sz: 2 });
  await wait(0.4);
  A.sfx('roar'); for (let i = 0; i < 30; i++) { s.hand = Math.min(1, s.hand + 0.05); await wait(0.02); }
  burst(p.x, p.y - 70, 40, { col: '#ffd080', speed: 80, life: 0.7 }); shake(8); A.sfx('clang');
  await say('ritsuko', 'It moved...? It broke the restraints.');
  await say('misato', "Impossible... the entry plug isn't even in!");
  p.blood = true;
  await say('shinji', '...Blood.', { thought: true });
  await litany("I MUSTN'T RUN AWAY", 6, 0.8);
  await say('shinji', "I'll do it. I'll pilot it.");
  await say('gendo', '...', {});
  await card('<div class="q">ENTRY PLUG INSERTED.<br>LCL FILLING.<br><br>"It\'s okay, Shinji. Once the LCL is in your lungs, it\'ll oxygenate your blood directly. You\'ll get used to it."</div>', 3.2);
  go('battle');
}

// ---------- 3. Tokyo-3 at night · Sachiel ----------
function cityMap(W, H) { const rows = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) r += (x % 11 < 2 || y % 9 < 2) ? ((x % 11 === 0 && y % 2 === 0 && y % 9 >= 2) || (y % 9 === 0 && x % 3 === 0 && x % 11 >= 2) ? 'l' : 'r') : 'p'; rows.push(r); } return rows; }
SCENES.battle = {
  map: cityMap(44, 36), ambient: [0.17, 0.22, 0.3], customControl: true,
  setup() {
    const s = this; s.lights = []; s.bld = []; s.sockets = []; s.cross = []; s.tele = []; s.shots = [];
    for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
      const ox = bx * 11 * 16 + 2 * 16, oy = by * 9 * 16 + 2 * 16;
      for (let k = 0; k < 3; k++) { const w = 34 + (hash(bx, by, k) * 26 | 0), d = 26 + (hash(by, bx, k) * 24 | 0), x = ox + 6 + k * 46, y = oy + 8 + (hash(bx, k, by) * 30 | 0); if (x + w > ox + 9 * 16) continue; s.bld.push({ x, y, w, d, h: 70 + hash(bx + k, by) * 80 | 0, tgt: null, retract: hash(k, bx + by) > 0.65, alive: true, seed: bx * 7 + by * 3 + k, shelter: hash(bx, by, 99 + k) > 0.5 }); }
    }
    for (let ix = 0; ix < 44; ix += 11) for (let iy = 0; iy < 36; iy += 9) s.lights.push({ x: ix * 16 + 16, y: iy * 16 + 16, r: 80, c: [140, 170, 210], i: 0.3 });
    [[3, 6], [26, 14], [37, 30], [8, 28]].forEach(([tx, ty]) => s.sockets.push({ x: tx * 16, y: ty * 16 }));
    const e = s.eva = ent({ id: 'eva', spr: 'eva01', x: 13 * 16, y: 20 * 16, dir: 'up', solid: false, rise: 1, fps: 4 });
    const a = s.sach = ent({ id: 'sach', spr: 'sachiel', x: 24 * 16, y: 11 * 16, dir: 'down', solid: false, fps: 3 });
    G.camTarget = { x: e.x, y: e.y - 20 };
    Object.assign(s, { phase: 'launch', armor: 100, sync: 41.3, field: 100, fieldDown: 0, core: 100, cable: s.sockets[0], cableMax: 300, battery: 300, atkT: 4, knifeT: 0, shotT: 0, ammo: 60, dashT: 0, grab: 0, cut: 0, stepT: 0, neutral: 0, lastHit: 0, collateral: 0, berserk: false, hug: 0 });
  },
  drawEnv(x, cam) {
    const s = this;
    // catapult hatch light column
    if (s.phase === 'launch') { const hx = s.eva.x - cam.x, hy = s.eva.y - cam.y; x.fillStyle = '#1a1a1a'; x.fillRect(hx - 18, hy - 8, 36, 12); x.fillStyle = '#e8b020'; x.fillRect(hx - 18, hy - 8, 36, 1); x.fillRect(hx - 18, hy + 3, 36, 1); }
    // power sockets
    s.sockets.forEach(k => { const X = k.x - cam.x, Y = k.y - cam.y; x.fillStyle = '#2a2e34'; x.fillRect(X - 9, Y - 18, 18, 18); x.fillStyle = '#4a525c'; x.fillRect(X - 9, Y - 18, 18, 3); x.fillStyle = '#ff9a2a'; x.fillRect(X - 3, Y - 12, 6, 6); });
    // buildings, back to front: they sink into the GeoFront when the alert sounds
    [...s.bld].sort((a, b) => a.y - b.y).forEach(b => {
      const X = b.x - cam.x, Y = b.y - cam.y; if (X > VW + 10 || X + b.w < -10 || Y - b.h > VH + 10 || Y + b.d < -10) return;
      if (!b.alive) { for (let i = 0; i < 24; i++) { x.fillStyle = hash(b.seed, i) > 0.5 ? '#4a4844' : '#2a2826'; x.fillRect(X + hash(i, b.seed) * b.w, Y + b.d - 8 + hash(b.seed, i, 3) * 10, 3 + hash(i, 1) * 6, 3); } return; }
      const h = b.h; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(X + 6, Y + 6, b.w, b.d);
      // front face
      { const g = x.createLinearGradient(0, Y + b.d - h, 0, Y + b.d); g.addColorStop(0, '#a8b4c0'); g.addColorStop(0.5, '#56616c'); g.addColorStop(1, '#14181c'); x.fillStyle = g; x.fillRect(X, Y + b.d - h, b.w, h); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(X + b.w - 6, Y + b.d - h, 6, h); x.fillStyle = 'rgba(200,215,230,.5)'; x.fillRect(X, Y + b.d - h, b.w, 1); }
      for (let wy = Y + b.d - h + 4; wy < Y + b.d - 6; wy += 7) for (let wx = X + 3; wx < X + b.w - 4; wx += 6) { const on = hash(wx + b.seed * 7, wy - Y, b.seed) > 0.62; x.fillStyle = on ? '#9ab0c8' : '#10161c'; x.fillRect(wx, wy, 3, 4); }
      // roof
      x.fillStyle = '#8a949e'; x.fillRect(X, Y + b.d - h - b.d * 0.6, b.w, b.d * 0.6); x.fillStyle = '#b4c0ca'; x.fillRect(X, Y + b.d - h - b.d * 0.6, b.w, 1); x.fillStyle = '#3a4048'; x.fillRect(X + 4, Y + b.d - h - b.d * 0.5, 10, 6); x.fillStyle = '#ff3a2a'; if ((G.t * 2 + b.seed) % 2 < 1) x.fillRect(X + b.w - 4, Y + b.d - h - b.d * 0.6 + 2, 2, 2);
      if (b.h < 14) { x.fillStyle = '#2a2e32'; x.fillRect(X, Y, b.w, b.d); x.fillStyle = '#e8b020'; for (let i = 0; i < b.w; i += 8) x.fillRect(X + i, Y, 4, 2); }
    });
    // telegraphs (drawn on the ASCII layer: the city itself warns you)
    s.tele.forEach(t => { if (t.kind === 'beam') { x.strokeStyle = `rgba(255,60,40,${0.4 + 0.4 * Math.sin(G.t * 30)})`; x.lineWidth = 2; x.beginPath(); x.arc(t.x - cam.x, t.y - cam.y, 26, 0, 6.28); x.stroke(); x.beginPath(); x.moveTo(t.x - cam.x - 30, t.y - cam.y); x.lineTo(t.x - cam.x + 30, t.y - cam.y); x.moveTo(t.x - cam.x, t.y - cam.y - 30); x.lineTo(t.x - cam.x, t.y - cam.y + 30); x.stroke(); } });
    // cross explosions burn into the ground
    s.cross.forEach(c => { const a = 1 - c.t / 2.2, X = c.x - cam.x, Y = c.y - cam.y; x.fillStyle = `rgba(255,230,200,${a})`; x.fillRect(X - 6 * c.s, Y - 400, 12 * c.s, 420); x.fillRect(X - 60 * c.s, Y - 70 * c.s, 120 * c.s, 14 * c.s); });
  },
  drawLight(l, cam) {
    const s = this;
    s.bld.forEach(b => { if (b.alive && b.h > 20) { light(b.x + b.w / 2 - cam.x, b.y + b.d - b.h / 2 - cam.y, b.w * 0.8, [150, 180, 220], 0.15); } });
    s.sockets.forEach(k => light(k.x - cam.x, k.y - 10 - cam.y, 30, [255, 150, 50], 0.4));
    light(s.sach.x - cam.x, s.sach.y - 18 - cam.y, 70 + (s.fieldDown > 0 ? 20 : 0), [255, 90, 50], 0.7);
    light(s.eva.x - cam.x, s.eva.y - 20 - cam.y, 60, [255, 150, 70], 0.75);
    if (s.phase === 'launch') light(s.eva.x - cam.x, s.eva.y - 30 - cam.y, 120, [255, 220, 160], 0.6 * s.eva.rise);
    s.cross.forEach(c => { const a = 1 - c.t / 2.2; light(c.x - cam.x, c.y - 40 - cam.y, 220 * c.s, [255, 220, 200], a); });
    s.tele.forEach(t => light(t.x - cam.x, t.y - cam.y, 34, [255, 40, 20], 0.5));
  },
  drawSpr(x, cam) {
    const s = this, e = s.eva, a = s.sach;
    // umbilical cable
    if (s.cable) { x.strokeStyle = '#0a0a0a'; x.lineWidth = 2; x.beginPath(); x.moveTo(s.cable.x - cam.x, s.cable.y - 10 - cam.y); x.quadraticCurveTo((s.cable.x + e.x) / 2 - cam.x, Math.max(s.cable.y, e.y) + 18 - cam.y, e.x - cam.x, e.y - 22 - cam.y); x.stroke(); x.strokeStyle = '#3a3a3a'; x.lineWidth = 1; x.stroke(); }
    // Sachiel's A.T. Field: an octagonal wall of light between it and you
    if (s.field > 0 && s.fieldDown <= 0 && s.phase === 'fight') {
      const ang = Math.atan2(e.y - a.y, e.x - a.x), fx = a.x + Math.cos(ang) * 30 - cam.x, fy = a.y - 18 + Math.sin(ang) * 22 - cam.y;
      const flick = s.neutral > 0 ? 0.5 + Math.random() * 0.5 : (G.t - s.lastField < 0.3 ? 1 : 0);
      if (flick > 0.3) { x.globalAlpha = 0.78; x.strokeStyle = s.neutral > 0 ? '#ffcc66' : '#ff9a2a'; x.lineWidth = 1; for (let r = 8; r <= 32; r += 8) { x.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8 * 6.28 + 0.39; const px = fx + Math.cos(t) * r * 0.35 * (s.field / 100 + 0.2), py = fy + Math.sin(t) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } x.globalAlpha = 1; }
    }
    // Unit-01's own field while neutralizing
    if (s.neutral > 0) { x.globalAlpha = 0.78; x.strokeStyle = '#ffb040'; const r = 10 + (G.t * 60) % 30; x.beginPath(); for (let i = 0; i <= 8; i++) { const t = i / 8 * 6.28 + 0.39; const px = e.x - cam.x + Math.cos(t) * r, py = e.y - 20 - cam.y + Math.sin(t) * r * 0.8; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.globalAlpha = 1; }
    // spear telegraph and lance
    s.tele.forEach(t => { if (t.kind === 'spear') { x.globalAlpha = 0.78; x.fillStyle = (G.t * 20 | 0) % 2 ? '#ff3a2a' : '#ffffff'; const n = 40; for (let i = 0; i < n; i += 2) x.fillRect(Math.round(lerp(t.x0, t.x1, i / n) - cam.x), Math.round(lerp(t.y0, t.y1, i / n) - cam.y), 1, 1); x.globalAlpha = 1; } });
    if (s.lance > 0) { x.globalAlpha = 0.78; x.strokeStyle = '#ffe8c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(s.lanceL.x0 - cam.x, s.lanceL.y0 - cam.y); x.lineTo(s.lanceL.x1 - cam.x, s.lanceL.y1 - cam.y); x.stroke(); x.globalAlpha = 1; }
    // knife
    if (s.knifeFx > 0) { x.globalAlpha = 0.78; x.strokeStyle = '#ffe0a0'; x.lineWidth = 1; const ang = Math.atan2(a.y - e.y, a.x - e.x); x.beginPath(); x.arc(e.x - cam.x, e.y - 22 - cam.y, 22, ang - 1.1 + (1 - s.knifeFx) * 1.2, ang + 0.2 + (1 - s.knifeFx) * 1.2); x.stroke(); x.globalAlpha = 1; }
    s.shots.forEach(b => { x.globalAlpha = 0.78; x.fillStyle = '#ffe080'; x.fillRect(Math.round(b.x - cam.x), Math.round(b.y - cam.y), 2, 1); x.globalAlpha = 1; });
  },
  update(dt) { battleUpdate(this, dt); },
  async script() {
    const s = this; A.choir([98, 116.5, 146.8, 174.6], 0.12); A.siren(true);
    await fadeIn(0.6); loc('Tokyo-3 · Central District', 'Angel alert · Level 1 battle configuration', 3.5);
    radio('ops', 'All buildings, retract to the GeoFront. Shelters sealed.', 3);
    s.bld.forEach(b => b.tgt = b.retract ? 8 : b.h); A.sfx('clang');
    await wait(1.4);
    radio('misato', 'EVANGELION, LAUNCH!', 2.5); A.sfx('beam'); shake(10);
    for (let i = 0; i < 40; i++) { s.eva.rise = Math.max(0, 1 - i / 30); await wait(0.03); }
    s.eva.rise = 0; s.phase = 'brace'; shake(14); A.sfx('clang'); A.siren(false); G.fx.flash = 0.6; G.fx.tint = [1, 0.9, 0.7];
    await say('misato', 'Final safety lock released. Shinji... just concentrate on walking.');
    await say('shinji', 'Walking...', { thought: true });
    await say('ritsuko', 'Picture it in your head. The Eva moves the way you think it.');
    $('hud').hidden = false; $('ctrl').hidden = false; s.phase = 'fight'; objective('Neutralize the A.T. Field. Destroy the core.');
    radio('ritsuko', 'An A.T. Field... as long as that exists, nothing will reach it.', 4);
  },
};
function hurt(s, dmg, why) {
  if (s.berserk) return;
  s.armor = Math.max(0, s.armor - dmg); s.sync = Math.max(0, s.sync - dmg * 0.35); s.lastHit = G.t;
  shake(10); A.sfx('hit'); G.fx.tear = Math.max(G.fx.tear, 0.9); G.fx.ab = 1; G.fx.flash = 0.35; G.fx.tint = [1, 0.15, 0.1];
  const lines = s.armor < 40 ? ['NOBODY NEEDS ME', "I DON'T WANT TO DIE", 'WHY DID YOU CALL ME HERE', 'MOTHER'] : ['IT HURTS', "I MUSTN'T RUN AWAY", "FATHER ISN'T WATCHING", "I'M SCARED"];
  intrude(pick(lines), 1.1, s.armor < 40);
  if (why === 'eye') radio('shinji', 'Aaagh! My eye! My EYE!', 2.5); else radio(pick(['misato', 'ritsuko']), pick(["Shinji, calm down! That's not your arm, it's the Eva's!", 'Pain feedback climbing. Sync ratio dropping!', 'Shinji! Get up!']), 2.5);
  if (s.armor <= 0 || s.sync <= 6) berserk(s);
}
function cutCable(s, why) { if (!s.cable) return; s.cable = null; A.sfx('slash'); shake(6); radio('ops', why || 'Umbilical cable severed! Switching to internal power. Activity limit: 5 minutes.', 4); intrude('INTERNAL POWER', 0.9); }
function crossBlast(s, x, y, sc = 1) {
  s.cross.push({ x, y, t: 0, s: sc }); A.sfx('beam'); setTimeout(() => A.sfx('boom'), 150); shake(16 * sc); G.fx.flash = 0.8; G.fx.tint = [1, 0.9, 0.8]; G.fx.tear = 1;
  s.bld.forEach(b => { if (b.alive && Math.hypot(b.x + b.w / 2 - x, b.y + b.d / 2 - y) < 50 * sc) { b.alive = false; s.collateral += b.shelter ? 2 : 1; } });
  burst(x, y - 10, 60, { col: '#ffd8a0', speed: 160, life: 1, sz: 2 });
}
function berserk(s) {
  if (s.berserk) return; s.berserk = true; G.flags.berserk = 1; s.fieldDown = 0;
  (async () => {
    radio('ops', 'Pilot unconscious! Unit-01... all signals lost!', 3); intrude('...', 1); await wait(1.5);
    s.eva.spr = 'eva01rage'; A.sfx('roar'); G.fx.red = 0.7; G.fx.tearBase = 0.5; shake(20);
    radio('ritsuko', "It can't be. It's going berserk.", 3);
    await wait(1.5); radio('misato', "...It's won.", 3);
  })();
}
function battleUpdate(s, dt) {
  const e = s.eva, a = s.sach;
  s.bld.forEach(b => { if (b.tgt != null && b.h !== b.tgt) b.h += Math.sign(b.tgt - b.h) * Math.min(Math.abs(b.tgt - b.h), dt * 30); });
  s.cross.forEach(c => c.t += dt); s.cross = s.cross.filter(c => c.t < 2.2);
  s.knifeFx = Math.max(0, (s.knifeFx || 0) - dt * 4); s.lance = Math.max(0, (s.lance || 0) - dt);
  for (const b of s.shots) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; if (Math.hypot(b.x - a.x, b.y - a.y + 16) < 14) { b.t = 0; if (s.fieldDown > 0) { s.core = Math.max(0, s.core - 1.1); burst(b.x, b.y, 3, { col: '#ff6040', speed: 40, life: 0.3 }); } else { s.field = Math.max(0, s.field - 0.35); s.lastField = G.t; burst(b.x, b.y, 2, { col: '#ffb040', speed: 30, life: 0.3 }); } } }
  s.shots = s.shots.filter(b => b.t > 0);
  if (s.phase !== 'fight') return;
  // power
  if (s.cable && Math.hypot(e.x - s.cable.x, e.y - s.cable.y) > s.cableMax) cutCable(s, 'Cable at full extension. Disconnected! Internal power only.');
  if (!s.cable) { s.battery -= dt; if (s.battery <= 0) { s.battery = 0; berserk(s); } }
  // HUD
  const bt = s.battery, mm = Math.floor(bt / 60), ss = Math.floor(bt % 60), cs = Math.floor((bt * 100) % 100);
  $('pw').textContent = s.cable ? '∞' : `${mm}:${String(ss).padStart(2, '0')}:${String(cs).padStart(2, '0')}`; $('pw').classList.toggle('int', !s.cable); $('pwLab').textContent = s.cable ? 'External power' : 'Internal power';
  $('sync').textContent = s.sync.toFixed(1) + '%'; $('armor').style.width = s.armor + '%'; const fv = s.fieldDown > 0 ? 0 : s.field; $('atf').textContent = s.fieldDown > 0 ? 'NEUTRALIZED' : fv.toFixed(0) + '%'; $('atfb').style.width = fv + '%'; $('core').textContent = s.core.toFixed(0) + '%';
  G.camTarget = { x: lerp(e.x, a.x, 0.35), y: lerp(e.y, a.y, 0.35) - 10 };
  const d = Math.hypot(e.x - a.x, e.y - a.y), syncF = 0.55 + s.sync / 90;
  // ---- Unit-01 ----
  s.neutral = 0;
  if (s.berserk) {
    const ang = Math.atan2(a.y - e.y, a.x - e.x); if (d > 26) { e.x += Math.cos(ang) * 90 * dt; e.y += Math.sin(ang) * 90 * dt; e.moving = true; e.anim += dt * 2; }
    else { s.field = 0; s.fieldDown = 9; s.knifeT -= dt; if (s.knifeT <= 0) { s.knifeT = 0.18; s.knifeFx = 1; s.core = Math.max(0, s.core - 6); A.sfx('slash'); burst(a.x, a.y - 16, 8, { col: '#ff3020', speed: 70, life: 0.5, sz: 2 }); shake(5); } }
  } else if (s.grab > 0) {
    s.grab -= dt; e.moving = false;
    if (pressed('j', ' ', 'k', 'e')) { s.grabEsc = (s.grabEsc || 0) + 1; shake(3); $('alert').textContent = 'BREAK FREE ' + '▮'.repeat(s.grabEsc) + '▯'.repeat(Math.max(0, 6 - s.grabEsc)); }
    if (s.grabEsc >= 6) { s.grab = 0; s.grabEsc = 0; e.x += (e.x - a.x) * 0.8; e.y += (e.y - a.y) * 0.8 + 10; radio('misato', 'You broke free! Now hit back!', 2.5); }
    else if (s.grab <= 0) { hurt(s, 16, 'eye'); s.grabEsc = 0; e.x += (e.x - a.x) * 0.8; e.y += 20; }
    else if ((s.grab * 3 | 0) !== (s.grabPrev | 0)) { hurt(s, 2, 'eye'); }
    s.grabPrev = s.grab * 3;
  } else {
    let dx = held('d', 'arrowright') - held('a', 'arrowleft'), dy = held('s', 'arrowdown') - held('w', 'arrowup'); const m = Math.hypot(dx, dy);
    const neut = held(' ');
    s.dashT = Math.max(0, s.dashT - dt); if (pressed('shift') && s.dashT <= 0 && m) { s.dashT = 0.9; e.dash = 0.25; A.sfx('step'); }
    e.dash = Math.max(0, (e.dash || 0) - dt);
    const sp = (neut ? 14 : (e.dash > 0 ? 150 : 40)) * (0.7 + s.sync / 140);
    if (m && sp) { e.x = clamp(e.x + dx / m * sp * dt, 20, G.scene.W - 20); e.y = clamp(e.y + dy / m * sp * dt, 50, G.scene.H - 10); e.moving = true; e.anim += dt; e.dir = dy < 0 ? 'up' : 'down'; s.stepT -= dt; if (s.stepT <= 0) { s.stepT = 0.55; A.sfx('step', 0.6); shake(2); } } else e.moving = false;
    // stomping through a standing building is collateral damage; people are sheltering underneath
    s.bld.forEach(b => { if (b.alive && b.h > 16 && e.x > b.x && e.x < b.x + b.w && e.y > b.y && e.y < b.y + b.d + 6) { b.alive = false; s.collateral += b.shelter ? 2 : 1; A.sfx('boom', 0.5); shake(8); burst(e.x, e.y - 8, 30, { col: '#8a8a86', speed: 60, life: 1, em: false, env: true, sz: 2 }); if (b.shelter) radio('ops', 'Shelter 3-B reports structural damage! Civilians inside!', 3); } });
    if (neut && d < 90 && s.fieldDown <= 0) { s.neutral = 1; s.field -= 42 * syncF * dt; if (Math.random() < dt * 8) A.sfx('field', 0.4); G.fx.tear = Math.max(G.fx.tear, 0.25); G.fx.ab = 0.4; if (s.field <= 0) { s.field = 0; s.fieldDown = 7; A.sfx('clang'); shake(10); G.fx.flash = 0.5; G.fx.tint = [1, 0.6, 0.2]; radio('ritsuko', "Unit-01 is neutralizing the field! It's open, NOW!", 3); prompt('FIELD DOWN — J  KNIFE THE CORE', 2.5); intrude('A.T. FIELD — NEUTRALIZED', 1); } }
    else if (!neut && d < 90 && s.fieldDown <= 0 && !s.hinted) { s.hinted = 1; prompt('HOLD  SPACE  — NEUTRALIZE A.T. FIELD', 3); }
    else if (neut && d >= 90 && Math.random() < dt * 2) radio('misato', "Too far! Get closer, the field won't reach!", 1.5);
    s.knifeT -= dt;
    if (pressed('j') && s.knifeT <= 0) { s.knifeT = 0.38; s.knifeFx = 1; A.sfx('slash'); if (d < 40) { if (s.fieldDown > 0) { s.core = Math.max(0, s.core - 7.5 * syncF); burst(a.x, a.y - 16, 10, { col: '#ff3020', speed: 80, life: 0.5, sz: 2 }); shake(4); } else { s.field = Math.max(0, s.field - 3); s.lastField = G.t; burst((a.x + e.x) / 2, (a.y + e.y) / 2 - 18, 6, { col: '#ffb040', speed: 60, life: 0.4 }); A.sfx('field', 0.5); } } }
    s.shotT -= dt;
    if (held('k') && s.shotT <= 0 && s.ammo > 0) { s.shotT = 0.11; s.ammo--; A.sfx('shot', 0.5); const ang = Math.atan2(a.y - 16 - (e.y - 24), a.x - e.x) + (Math.random() - 0.5) * 0.08; s.shots.push({ x: e.x + 6, y: e.y - 24, vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340, t: 1 }); burst(a.x + (Math.random() - 0.5) * 30, a.y - 10, 1, { col: '#6a6a66', speed: 8, g: -6, life: 2.5, em: false, env: true, sz: 3 }); if (s.ammo === 0) radio('misato', "Out of ammo. Rifles won't do it anyway. Use the Progressive Knife!", 3); }
    if (pressed('e')) { const k = s.sockets.find(k => Math.hypot(k.x - e.x, k.y - e.y) < 34); if (k && !s.cable) { s.cable = k; A.sfx('clang'); radio('ops', 'Umbilical cable connected. External power restored.', 3); } }
    if (s.sync < 14 && !s.offered) { s.offered = 1; radio('shinji', "I can't... I want to go home... [R] run away", 4); }
    if (s.offered && pressed('r')) { intrude('RUN AWAY', 1.2, true); s.sync = 0; berserk(s); G.flags.ranAway = 1; }
    if (s.ammo === 0 && pressed('k')) { }
  }
  if (s.fieldDown > 0) { s.fieldDown -= dt; if (s.fieldDown <= 0 && !s.berserk) { s.field = 55; s.lastField = G.t; radio('ritsuko', "It's restoring its A.T. Field!", 2); } }
  else if (s.neutral === 0 && s.field < 100) s.field = Math.min(100, s.field + dt * 4);
  // ---- Sachiel ----
  if (s.core <= 0 && s.phase === 'fight') { s.phase = 'end'; sachielEnd(s); return; }
  s.tele.forEach(t => t.t -= dt);
  for (const t of s.tele.filter(t => t.t <= 0)) {
    if (t.kind === 'spear') { s.lance = 0.25; s.lanceL = t; const L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), u = ((e.x - t.x0) * (t.x1 - t.x0) + (e.y - 20 - t.y0) * (t.y1 - t.y0)) / (L * L); const px = t.x0 + (t.x1 - t.x0) * clamp(u, 0, 1), py = t.y0 + (t.y1 - t.y0) * clamp(u, 0, 1); A.sfx('slash'); if (Math.hypot(e.x - px, e.y - 20 - py) < 12) hurt(s, 13); }
    if (t.kind === 'beam') { crossBlast(s, t.x, t.y); if (Math.hypot(e.x - t.x, e.y - t.y) < 30) hurt(s, 20); if (s.cable && !s.cutOnce) { s.cutOnce = 1; cutCable(s); } }
  }
  s.tele = s.tele.filter(t => t.t > 0);
  if (s.berserk) { a.moving = false; return; }
  const ang = Math.atan2(e.y - a.y, e.x - a.x);
  if (d < 30 && s.grab <= 0) { a.x -= Math.cos(ang) * 40 * dt; a.y -= Math.sin(ang) * 40 * dt; }
  if (d > 60 && s.grab <= 0) { a.x += Math.cos(ang) * 13 * dt; a.y += Math.sin(ang) * 13 * dt; a.moving = true; a.anim += dt; } else a.moving = false;
  s.atkT -= dt;
  if (s.atkT <= 0 && s.tele.length === 0 && s.grab <= 0) {
    s.atkT = 2.4 + Math.random() * 1.6 - (100 - s.core) / 80;
    if (d < 38 && Math.random() < 0.45) { s.grab = 2.6; s.grabEsc = 0; radio('misato', "It's got the head! Shinji, break free!", 2.6); prompt('MASH  J  TO BREAK FREE', 2.6); }
    else if (d < 130 && Math.random() < 0.6) s.tele.push({ kind: 'spear', t: 0.75, x0: a.x, y0: a.y - 20, x1: a.x + Math.cos(ang) * 130, y1: a.y - 20 + Math.sin(ang) * 130 });
    else { s.tele.push({ kind: 'beam', t: 1.15, x: e.x, y: e.y }); A.sfx('alarm'); }
  }
}
async function sachielEnd(s) {
  G.fx.tearBase = 0; const e = s.eva, a = s.sach;
  radio('ritsuko', 'Core integrity zero... wait. It is changing shape!', 3); A.sfx('roar');
  await walkTo(a, e.x, e.y - 4, 40); a.y = e.y - 4;
  radio('misato', "It's wrapping itself around Unit-01! It's going to self-destruct!", 3); intrude(s.berserk ? '' : 'HOLD THE FIELD', 1, true);
  for (let i = 0; i < 20; i++) { G.fx.flash = 0.2 + i * 0.03; G.fx.tint = [1, 0.3, 0.2]; shake(i); await wait(0.08); }
  crossBlast(s, e.x, e.y, 3.2); G.fx.flash = 1.6; G.fx.tint = [1, 1, 1];
  G.ents.splice(G.ents.indexOf(a), 1); await wait(2.4);
  $('hud').hidden = true; $('ctrl').hidden = true; G.fx.red = 0; e.spr = s.berserk ? 'eva01rage' : 'eva01';
  G.flags.collateral = s.collateral;
  await say('ops', 'Pattern blue... gone. Target silenced.');
  if (s.berserk) { await say('ritsuko', 'Unit-01 is standing in the fire. On its own. Its jaw armor is... open.'); await say('misato', '...So that is what we are riding into battle.'); }
  else { await say('misato', 'Shinji? Shinji, answer me. ...It\'s over. You did it.'); }
  await fadeOut(2); A.stopChoir(); go('hospital');
}

// ---------- 4. An unfamiliar ceiling ----------
SCENES.hospital = {
  map: ["##############", "FFFFFWFFFFWFFF", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "wwwwwwwwwwwwww", "##############"],
  ambient: [0.34, 0.36, 0.4], dither: 0.1,
  setup() { this.lights = [{ x: 5 * 16, y: 1 * 16 + 10, r: 60, c: [230, 240, 255], i: 0.5 }, { x: 10 * 16, y: 1 * 16 + 10, r: 60, c: [230, 240, 255], i: 0.5 }]; G.props.push({ k: 'bed', x: 3 * 16, y: 6 * 16 }); G.player = ent({ id: 'shinji', spr: 'shinji', x: 3 * 16 + 13, y: 4 * 16 + 4, visible: false }); G.camTarget = { x: 7 * 16, y: 4 * 16 + 20 }; },
  drawSpr(x, cam) { if (this.lying) { const S = sprites('shinji').front; x.save(); x.translate(3 * 16 + 6 - cam.x, 6 * 16 - 20 - cam.y); x.drawImage(S, 0, 0, 12, 9, 2, -8, 12, 9); x.restore(); } },
  async script() {
    const s = this; s.lying = true;
    await card('<div class="q" style="text-align:left">. . .</div>', 1.4);
    await card('<div class="t" style="font-size:3em">An unfamiliar ceiling.</div><div class="jp">知らない、天井</div>', 3.2);
    await fadeIn(1.2); loc('NERV Central Hospital', 'Day 2', 3);
    await say('shinji', "I don't remember the end. Only the light. And the feeling that something inside the Eva was... holding me.", { thought: true });
    const m = ent({ id: 'misato', spr: 'misato', x: 13 * 16, y: 4 * 16 + 4, dir: 'down' }); await walkTo(m, 6 * 16, 4 * 16 + 4, 40);
    if (G.flags.berserk) await say('misato', "No injuries, the doctors say. ...Good.");
    else await say('misato', "No injuries, the doctors say. You did well, Shinji.");
    await say('shinji', 'Is my father coming?');
    await say('misato', '...He sent a memo. Your living arrangements. A single room, on your own.');
    await say('shinji', "That's fine. I'm used to being alone. It's easier.");
    await say('misato', "Nope. Not happening. You're moving in with me.");
    await say('shinji', 'What? Why?');
    await say('misato', "...Ritsuko? Yeah, it's me. I'm taking him in. What? Of course I'm not going to do anything to him! Jeez, can't you take a joke?");
    await say('misato', 'Pack your stuff, roomie. Tonight we party. Beer for me, juice for you!');
        go('rooftop');
  },
};

// ---------- 5. School rooftop · the cost ----------
SCENES.rooftop = {
  map: ["########################", "#####FFFF###############", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "fccccccccccccccccccccccf", "ffffffffffffffffffffffff"],
  ambient: [0.36, 0.26, 0.24], cicadas: true,
  setup() {
    this.lights = [];
    G.props.push({ k: 'tank', x: 16 * 16, y: 4 * 16 + 4, w: 36, solid: true });
    G.player = ent({ id: 'shinji', spr: 'shinji', x: 12 * 16, y: 6 * 16, dir: 'down' });
  },
  drawSky(l, cam) { const g = l.createLinearGradient(0, 0, VW, VH); g.addColorStop(0, 'rgba(255,140,70,.4)'); g.addColorStop(1, 'rgba(40,20,60,0)'); l.fillStyle = g; l.fillRect(0, 0, VW, VH); },
  async script() {
    const s = this; A.cicadas(true); A.choir([164.8, 196, 246.9, 293.7], 0.06);
    await fadeIn(1); loc('Tokyo-3 First Municipal Middle School', 'Class 2-A · Rooftop · Day 9', 3.5);
    await say('shinji', 'A week of classes. Nobody talks to me. Everybody knows anyway.', { thought: true });
    const t = ent({ id: 'toji', spr: 'toji', x: 7 * 16, y: 2 * 16 + 14, dir: 'down' }), k = ent({ id: 'kensuke', spr: 'kensuke', x: 6 * 16, y: 2 * 16 + 14, dir: 'down' });
    A.sfx('clang', 0.4); await walkTo(t, G.player.x - 14, G.player.y, 50); walkTo(k, G.player.x - 30, G.player.y - 8, 45);
    await say('toji', "Transfer student. You're the one who pilots that robot, right?");
    const col = G.flags.collateral || 0;
    if (col >= 4) await say('toji', "My little sister was in a shelter that night. The ceiling came down. She's still in the hospital. They don't know if she'll walk.");
    else await say('toji', "My little sister was in a shelter that night. When the robot fell, the whole thing shook. She got cut up by the glass. She's eight.");
    await say('toji', "Sorry, transfer student. I gotta hit you. Otherwise I can't stand it.");
    shake(14); A.sfx('hit'); G.fx.flash = 0.6; G.fx.tint = [1, 1, 1]; G.fx.tear = 0.8; G.player.y += 10;
    intrude(col >= 4 ? 'MY FAULT' : '', 1.2, true);
    await say('kensuke', "Sorry. His sister got hurt, that's all. ...Hey, is it true the Unit-01 knife is a vibrating blade? Ultrasonic? I'd kill to film it— ...Sorry. Forget it.");
    const c = await choose(['"...I didn\'t ask to pilot it."', '"I\'m sorry. About your sister."', '"..." (say nothing)']);
    if (c === 0) await say('toji', 'Tch.');
    if (c === 1) await say('toji', 'Shut up.');
    if (c === 2) await say('toji', '...');
    G.flags.toji = c;
    const r = ent({ id: 'rei', spr: 'rei', x: 7 * 16, y: 2 * 16 + 14, dir: 'down' });
    await walkTo(r, G.player.x - 4, G.player.y - 16, 40);
    await say('rei', 'Emergency call. I am going ahead.');
    await say('kensuke', 'Ayanami. The other pilot. ...She never talks to anyone.');
    await walkTo(r, 7 * 16, 2 * 16 + 14, 50); r.visible = false;
    await say('shinji', "Why do I pilot the Eva?", { thought: true });
    const w = await choose(['Because my father finally asked me for something.', "Because if I don't, someone like her will.", "I don't know. I don't know anything."]);
    G.flags.why = w;
    await say('shinji', ["...Because he said 'come'.", '...So she doesn\'t have to.', '...'][w], { thought: true });
    await fadeOut(2);
    await card('<div class="ep">EPISODE:2</div><div class="t">RAMIEL</div><div class="jp">決戦、第3新東京市</div><div class="q" style="margin-top:1.5em;font-size:1em">"You will not die. I will protect you."<br>— Rei Ayanami</div><div class="q" style="margin-top:1.5em;font-size:.7em;opacity:.6">to be continued · press R to restart</div>', 999);
  },
};

// ============ boot ============
function boot() {
  requestAnimationFrame(frame);
  const begin = () => { if ($('start').hidden) return; $('start').hidden = true; A.start(); go(location.hash.slice(1) in SCENES ? location.hash.slice(1) : 'street'); };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r' && G.sceneName === 'rooftop') location.reload(); begin(); });
  $('start').addEventListener('pointerdown', begin);
  go_preview();
}
// a living backdrop behind the title screen
function go_preview() { const s = SCENES.street; G.scene = s; s.baked = bakeMap(s.map); s.W = s.map[0].length * TS; s.H = s.map.length * TS; s.setup(); G.ents = []; G.cam.x = 260; G.cam.y = 0; }
boot();
