'use strict';
// Art: every sprite is an original pixel map; tiles and props are painted procedurally.
const TS = 16;
function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rgb(c, m = 1) { return `rgb(${c[0] * m | 0},${c[1] * m | 0},${c[2] * m | 0})`; }
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

// ---------- pixel maps ----------
// pal: char -> '#rrggbb' or ['#rrggbb', true] (emissive: renders unlit, glows through the dark)
function pixmap(rows, pal, w) {
  w = w || Math.max(...rows.map(r => r.length));
  const c = mk(w, rows.length), x = c.getContext('2d');
  rows.forEach((r, y) => { [...r.padEnd(w, '.').slice(0, w)].forEach((ch, i) => { const p = pal[ch]; if (!p) return; const em = Array.isArray(p); x.fillStyle = em ? p[0] + 'c8' : p; x.fillRect(i, y, 1, 1); }); });
  return c;
}
const mirror = rows => rows.map(r => r + [...r].reverse().join(''));
function flipX(c) { const o = mk(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; }

// ---------- humans ----------
const HEADS = {
  shinji: ["...kkkkk....", "..kHHHHHkk..", ".kHHHhHHHHk.", ".kHhHHHhHHk.", ".kHsHsHHsHk.", ".khssssssHk.", ".kseSssSesk.", "..kssmmssk..", "...kSssSk..."],
  rei: ["...kkkkkk...", "..kHHHHHHk..", ".kHHhHHhHHk.", ".kHHHHHHHHk.", ".kHhsHHshHk.", ".kHssssssHk.", ".kHessssEHk.", ".kHssssssHk.", "..kkSssSkk.."],
  asuka: ["...kkkkkk...", "..kHHHHHHk..", ".krHHhHHHrk.", ".krHHHHHHrk.", "kHHHsHHsHHHk", "kHhssssssHhk", "kHsessssesHk", "kHhssmmssHhk", "kHH.kSSk.HHk"],
  misato: ["...kkkkkk...", "..kHHHHHHk..", ".kHHHHhHHHk.", ".kHhHHHHhHk.", "kHHsHHHHsHHk", "kHssssssssHk", "kHseSssSesHk", "kHHssmmssHHk", "kHH.kSSk.HHk"],
  gendo: ["...kkkkkk...", "..kHHHHHHk..", ".kHHHHHHHHk.", ".kHssssssHk.", ".ksssssssSk.", ".kooosSoook.", ".kSssssssSk.", ".khhssssShk.", "..khhhhhhk.."],
  toji: ["............", "...kkkkkk...", "..kHHHHHHk..", ".kHhHHHHhHk.", ".kssssssssk.", ".kssssssssk.", ".kseSssSesk.", "..kssmmssk..", "...kSSSSk..."],
  kensuke: ["...kkkkk....", "..kHHHHHkk..", ".kHHHHHHHHk.", ".kHHhHHhHHk.", ".kHssssssHk.", ".kgggsSgggk.", ".ksfssssfsk.", "..kssssssk..", "...kSssSk..."],
  ritsuko: ["...kkkkkk...", "..kHHHHHHk..", ".kHHhHHhHHk.", ".kHHHHHHHHk.", ".kHhsHHshHk.", ".kHssssssHk.", ".kHessssesk.", ".kHssssmsHk.", "..kkSssSkk.."],
};
const BODIES = {
  boy: ["..kkTTTTkk..", ".kTTTTTTTTk.", ".kTtTTTTtTk.", ".kTtTTTTtTk.", ".ksktTTtksk.", "..kBBBBBBk..", "..kBBBBBBk..", "..kBBkkBBk..", "..kBbk.kbBk.", "..kBbk.kbBk.", "..kBBk.kBBk.", "..kFFk.kFFk.", "..kkkk.kkkk."],
  girl: ["..kkTTTTkk..", ".kTTrrTTTTk.", ".kTtTTTTtTk.", ".kTtTTTTtTk.", ".ksBBBBBBsk.", ".kBBBBBBBBk.", "kBBbBBBBbBBk", "kkkkkkkkkkkk", "..ksk..ksk..", "..ksk..ksk..", "..kwk..kwk..", "..kFk..kFk..", "..kkk..kkk.."],
  coat: [".kkTTTTTTkk.", "kTTTTttTTTTk", "kTtTTttTTtTk", "kTtTTttTTtTk", "kgkTTttTTkgk", ".kTTTttTTTk.", ".kTTTttTTTk.", ".kTTTttTTTk.", ".kTTTttTTTk.", ".kkTTkkTTkk.", "..kBBk.kBBk.", "..kFFk.kFFk.", "..kkkk.kkkk."],
  plug: ["..kkTTTTkk..", ".kTTrTTrTTk.", ".kTtTTTTtTk.", ".kTtTrrTtTk.", ".kTkTTTTkTk.", "..kTTTTTTk..", "..kTTTTTTk..", "..kTTkkTTk..", "..kTtk.ktTk.", "..kTtk.ktTk.", "..kTTk.kTTk.", "..krrk.krrk.", "..kkkk.kkkk."],
};
const K = '#0b0b12';
const CAST = {
  shinji: { head: 'shinji', body: 'boy', pal: { k: K, H: '#3a2a22', h: '#22180f', s: '#f0c8a8', S: '#c89878', e: '#2a3a5a', m: '#b07060', T: '#e8e8ec', t: '#b8bcc8', B: '#26304a', b: '#1a2034', F: '#30241c' } },
  rei: { head: 'rei', body: 'girl', pal: { k: K, H: '#9ec2e6', h: '#6f93bf', s: '#f4ece8', S: '#cdbcb8', e: ['#ff2a3a', 1], E: ['#ff2a3a', 1], m: '#c08080', T: '#eef0f4', t: '#c0c4d0', r: '#c02030', B: '#2a4a8a', b: '#1c3466', w: '#e8e8e8', F: '#5a3a28' } },
  asuka: { head: 'asuka', body: 'girl', pal: { k: K, H: '#e8642a', h: '#b8401a', r: ['#ff3030', 1], s: '#f6d2b8', S: '#d0a888', e: '#3a7ad8', m: '#c06060', T: '#f2d040', t: '#c8a420', B: '#f2d040', b: '#c8a420', w: '#ffffff', F: '#8a2a20' }, hairDown: true },
  misato: { head: 'misato', body: 'coat', pal: { k: K, H: '#4a2a6a', h: '#2e1846', s: '#f2ccb0', S: '#c89c80', e: '#6a3a28', m: '#c84040', T: '#c8323a', t: '#1a1a22', g: '#f2ccb0', B: '#1a1a22', F: '#1a1a22' }, hairDown: true, cross: true },
  gendo: { head: 'gendo', body: 'coat', pal: { k: K, H: '#1a1614', h: '#2a221c', s: '#d8b494', S: '#a8846a', o: ['#ff7a1a', 1], T: '#2a2420', t: '#3a322a', g: '#f0f0f0', B: '#2a2420', F: '#101010' } },
  toji: { head: 'toji', body: 'boy', pal: { k: K, H: '#141414', h: '#2a2a2a', s: '#c8946a', S: '#9a6a48', e: '#20160e', m: '#7a4030', T: '#18181c', t: '#3a3a44', B: '#18181c', b: '#2a2a30', F: '#e8e8e8' } },
  kensuke: { head: 'kensuke', body: 'boy', pal: { k: K, H: '#7a5030', h: '#523418', s: '#f0c8a8', S: '#c89878', g: '#9aa0a8', f: '#c87858', T: '#e8e8ec', t: '#b8bcc8', B: '#26304a', b: '#1a2034', F: '#30241c' } },
  ritsuko: { head: 'ritsuko', body: 'coat', pal: { k: K, H: '#e8d27a', h: '#b8a050', s: '#f0d0b8', S: '#c8a088', e: '#2a6a4a', m: '#3a2a2a', T: '#f0f0f2', t: '#3a5a8a', g: '#f0d0b8', B: '#1a1a22', F: '#1a1a22' } },
  reiplug: { head: 'rei', body: 'plug', pal: { k: K, H: '#9ec2e6', h: '#6f93bf', s: '#f4ece8', S: '#cdbcb8', e: ['#ff2a3a', 1], E: ['#ff2a3a', 1], m: '#c08080', T: '#f2f2f6', t: '#c4c8d4', r: '#e04a20' } },
};
function buildHuman(id) {
  const d = CAST[id]; const head = HEADS[d.head], body = BODIES[d.body];
  let rows = [...head, ...body].map(r => r.padEnd(12, '.'));
  if (d.hairDown) rows = rows.map((r, y) => (y >= 8 && y <= 14) ? 'kH' + r.slice(2, 10) + 'Hk' : r);
  const pal = Object.assign({}, d.pal);
  const front = pixmap(rows, pal, 12);
  if (d.cross) { const x = front.getContext('2d'); x.fillStyle = '#e8d070'; x.fillRect(6, 10, 1, 3); x.fillRect(5, 11, 3, 1); }
  // back view: face pixels become hair
  const back = pixmap(rows.map((r, y) => y < 9 ? r.replace(/[sSeEmogf]/g, y < 8 ? 'H' : 'k') : r), Object.assign({}, pal, { H: pal.H }), 12);
  const frames = c => [c, legShift(c, 0), c, legShift(c, 1)];
  return { down: frames(front), up: frames(back), w: 12, h: rows.length, front };
}
function legShift(c, side) {
  const o = mk(c.width, c.height), x = o.getContext('2d');
  x.drawImage(c, 0, 0);
  const sx = side ? 6 : 0; x.clearRect(sx, 17, 6, c.height - 17); x.drawImage(c, sx, 17, 6, c.height - 17, sx, 16, 6, c.height - 17);
  return o;
}

// ---------- Evangelion Unit-01 (24 x 38) ----------
const EVA01_HALF = [
  "...........k", "..........kP", "..........kP", "..........kP", ".........kpP", "........kpPP", "........kpgG", "........kyyG", "........kpgg", "........kGgg", ".........kGg",
  ".....kkk.kpk", "...kkpppkkpp", "..kpPPPPpkpp", "..kpPPPPPpkp", "..kpppppppkp", "..kkpggpkkpp", "...kpk.kppgg", "...kpk.kpggP", "...kPk.kppPP", "...kPk.kpPPP", "...kgk.kpppp", "...kpk.kppkk", "...kpk.kpgpk", "..kppk.kpppk", "..kGGk..kppk", "..kkkk..kppk",
  "......kpppk.", "......kpPpk.", "......kpPpk.", "......kgggk.", "......kpPpk.", "......kpPpk.", ".....kppPpk.", ".....kpppk..", ".....kpgpk..", "....kppppk..", "....kkkkkk.."];
const EVA_PAL = { k: '#0a0614', p: '#4a2c7a', P: '#7650b4', g: ['#7cf060', 1], G: '#3a9a3a', y: ['#f8f040', 1] };
const EVA_PAL_RAGE = Object.assign({}, EVA_PAL, { y: ['#ff4020', 1], g: ['#ff9030', 1] });
// Unit-00 (prototype orange-yellow) for Rei
const EVA00_PAL = { k: '#120a04', p: '#c87a1a', P: '#f0b040', g: ['#ffffff', 1], G: '#a0a0a8', y: ['#f8f8f8', 1] };
function buildEva(pal) {
  const base = pixmap(mirror(EVA01_HALF), pal, 24);
  const walk = side => { const o = mk(24, 38), x = o.getContext('2d'); x.drawImage(base, 0, 0); const sx = side ? 12 : 0; x.clearRect(sx, 27, 12, 11); x.drawImage(base, sx, 27, 12, 11, sx, 26, 12, 11); return o; };
  const back = pixmap(mirror(EVA01_HALF).map((r, y) => y < 11 ? r.replace(/[yg]/g, 'p') : r), pal, 24);
  return { down: [base, walk(0), base, walk(1)], up: [back, walk(0), back, walk(1)], w: 24, h: 38 };
}

// ---------- Sachiel, the Third Angel (36 x 35) ----------
const SACHIEL_HALF = [
  "................kkkk", "...............kdddd", "..............kdDddd", "..............kdddDd", "...............kdddd", "........kkkk...kkddd", "......kkbbbbkk.kdddd", ".....kbbbbbbbbkkdddd", "....kbbBbbbbbbbkdddd", "....kbBkkkkbbbbkdkkk",
  "....kbk....kbbkdkmmm", "....kkk.....kkdkmmmm", "....kdk.....kddkmmmm", "....kdk.....kddkmeem", "....kdk.....kddkmeem", "....kdk.....kddkmmmm", "....kdk.....kddkMmmm", "...kbbk.....kdddkMmm", "...kbbk.....kdddkkMm", "...kBBk.....kddddkkM",
  "....kdk.....kdrdddkk", "....kdk.....kdrddddd", "....kdk.....kdrdddkk", "....kdk.....kddddkcc", "....kdk.....kdddkcCc", "....kdk.....kdddkccc", "....kdk.....kdddkccc", "...kmmk.....kddddkcc", "...kmmk.....kdrddkkk", "...kkkk.....kdrddddd",
  "............kdrrdddd", ".............kddddkk", ".............kdddddd", "............kddddddd", "............kddddk..", "............kddddk..", "............kddddk..", "...........kdbbdk...", "...........kddddk...", "...........kdddk....",
  "...........kdddk....", "..........kdddk.....", "..........kdddk.....", ".........kbbbbbk....", ".........kkkkkkk...."];
const SACH_PAL = { k: '#030504', d: '#1d2e25', D: '#0f1a14', r: '#3e6048', b: '#d8d0b4', m: '#ece8da', M: '#9a978a', e: '#050505', c: ['#ff2626', 1], C: ['#ff9a8a', 1] };
function buildSachiel(pal) { const c = pixmap(mirror(SACHIEL_HALF), pal || SACH_PAL, 40); return { down: [c, c, c, c], up: [c, c, c, c], w: 40, h: 45 }; }

// ---------- tiles ----------
const SOLID = new Set(['#', 'F', 'W', 'f', '~', 'L', 'G', 'X']);
function paintTile(x, t, px, py, tx, ty, at) {
  const n = (a, b, s) => hash(tx * 16 + a, ty * 16 + b, s);
  const fill = (c, ax = 0, ay = 0, w = 16, h = 16) => { x.fillStyle = c; x.fillRect(px + ax, py + ay, w, h); };
  const speckle = (base, amt, s = 1) => { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = (n(i, j, s) - 0.5) * amt * 0.35; x.fillStyle = rgb(base, 1 + v); x.fillRect(px + i, py + j, 1, 1); } };
  switch (t) {
    case '#': speckle([46, 52, 62], 0.35); fill('rgba(0,0,0,.25)', 0, 0, 16, 2); break;
    case 'F': case 'W': case 'G': {
      speckle([88, 96, 104], 0.3, 2);
      { const top = !at(tx, ty - 1, 'F') && !at(tx, ty - 1, 'W') && !at(tx, ty - 1, 'G'); const g = x.createLinearGradient(0, py, 0, py + 16); g.addColorStop(0, top ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,0)'); g.addColorStop(1, top ? 'rgba(0,0,0,.1)' : 'rgba(0,0,0,.45)'); x.fillStyle = g; x.fillRect(px, py, 16, 16); if (top) { x.fillStyle = 'rgba(220,230,240,.35)'; x.fillRect(px, py, 16, 1); } }
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(px + (tx % 2 ? 15 : 7), py, 1, 16); x.fillRect(px, py + 15, 16, 1);
      for (let i = 0; i < 16; i++) if (n(i, 0, 9) > 0.7) { x.fillStyle = 'rgba(20,30,30,.35)'; x.fillRect(px + i, py + (n(i, 1, 9) * 8 | 0), 1, 6 + (n(i, 2, 9) * 8 | 0)); }
      if (t === 'W') { fill('#141a22', 3, 3, 10, 9); const on = n(0, 0, 7) > 0.35; fill(on ? '#7a6040' : '#1a2230', 4, 4, 8, 7); if (on) { fill('#a08860', 4, 4, 8, 2); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(px + 7, py + 4, 1, 7); } }
      if (t === 'G') { fill('#0a0e10', 0, 4, 16, 9); fill('#ff9a3a', 0, 6, 16, 5); fill('#ffe0b0', 0, 7, 16, 1); }
      break;
    }
    case 's': speckle([88, 96, 100], 0.3, 3); x.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 16; i += 8) { x.fillRect(px + i, py, 1, 16); x.fillRect(px, py + i, 16, 1); } fill('rgba(255,255,255,.08)', 1, 1, 6, 1); break;
    case 'r': case 'l': speckle([40, 46, 52], 0.5, 4); if (n(3, 3, 5) > 0.75) { x.fillStyle = 'rgba(0,0,0,.6)'; let cx = n(1, 1, 5) * 16, cy = 0; for (let k = 0; k < 16; k++) { x.fillRect(px + cx, py + cy, 1, 1); cx += (n(k, 2, 5) - 0.5) * 3; cy += 1; } } if (t === 'l' && tx % 3 < 2) fill('#d8d8c8', 0, 7, 16, 2); break;
    case 'f': speckle([110, 112, 110], 0.15, 3); fill('rgba(0,0,0,.35)', 0, 12, 16, 4); fill('#7a8290', 0, 4, 16, 2); fill('#5a606a', 0, 6, 16, 1); fill('#4a5058', 0, 8, 16, 1); if (tx % 2 === 0) fill('#5a6068', 2, 4, 2, 9); break;
    case 'S': for (let k = 0; k < 4; k++) { const yy = py + k * 4; fill('#8a96a0', 0, k * 4, 16, 1); fill('#6a7680', 0, k * 4 + 1, 16, 1); fill('#3a444c', 0, k * 4 + 2, 16, 1); fill('#1c2228', 0, k * 4 + 3, 16, 1); } if (!at(tx - 1, ty, 'S')) fill('#c0ccd4', 0, 0, 2, 16); if (!at(tx + 1, ty, 'S')) fill('#14181c', 14, 0, 2, 16); break;
    case 'g': speckle([34, 58, 46], 0.6, 6); for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(120,170,120,.35)'; x.fillRect(px + n(k, 0, 6) * 16, py + n(k, 1, 6) * 14, 1, 2); } break;
    case '~': speckle([30, 110, 122], 0.45, 7); break;
    case 'L': speckle([90, 46, 30], 0.35, 8); break;
    case '=': fill('#1a1e24'); x.fillStyle = '#5a6470'; for (let i = 0; i < 16; i += 3) x.fillRect(px + i, py, 1, 16); for (let j = 0; j < 16; j += 4) x.fillRect(px, py + j, 16, 1);
      if (!at(tx, ty - 1, '=')) { fill('#c0c8d0', 0, 0, 16, 2); fill('#e8a020', 0, 2, 16, 1); }
      if (!at(tx, ty + 1, '=')) { fill('#c0c8d0', 0, 14, 16, 2); fill('rgba(0,0,0,.6)', 0, 16, 16, 3); }
      if (!at(tx - 1, ty, '=')) fill('#c0c8d0', 0, 0, 2, 16); if (!at(tx + 1, ty, '=')) fill('#c0c8d0', 14, 0, 2, 16); break;
    case 'm': speckle([70, 74, 80], 0.2, 10); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(px, py, 16, 1); x.fillRect(px, py, 1, 16); x.fillStyle = 'rgba(255,255,255,.25)'; [[3, 3], [12, 3], [3, 12], [12, 12]].forEach(([a, b]) => x.fillRect(px + a, py + b, 1, 1)); break;
    case 'h': for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = ((i + j + px) >> 2) % 2 ? '#e8b020' : '#1a1a1a'; x.fillRect(px + i, py + j, 1, 1); } break;
    case 'p': speckle([112, 124, 132], 0.3, 11); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(px, py, 16, 1); x.fillRect(px, py, 1, 16); fill('rgba(255,200,60,.5)', 0, 0, (tx + ty) % 4 === 0 ? 16 : 0, 2); break;
    case 'c': speckle([92, 96, 98], 0.25, 12); break;
    case 'w': speckle([210, 214, 220], 0.06, 13); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(px, py, 16, 1); x.fillRect(px, py, 1, 16); break;
    case 'X': speckle([60, 30, 20], 0.3, 14); break;
    default: fill('#000');
  }
}
function bakeMap(rows) {
  const H = rows.length, W = rows[0].length;
  const c = mk(W * TS, H * TS), x = c.getContext('2d');
  const at = (tx, ty, ch) => rows[ty] && rows[ty][tx] === ch;
  const isSolidFace = (tx, ty) => rows[ty] && 'FWG'.includes(rows[ty][tx]);
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) paintTile(x, rows[ty][tx], tx * TS, ty * TS, tx, ty, at);
  // contact shadows under walls and along water edges (ambient occlusion)
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const t = rows[ty][tx];
    if (isSolidFace(tx, ty - 1) && !SOLID.has(t)) { const g = x.createLinearGradient(0, ty * TS, 0, ty * TS + 14); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(tx * TS, ty * TS, TS, 14); }
    if ((t === '~' || t === 'L') && rows[ty - 1] && !'~L'.includes(rows[ty - 1][tx])) { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(tx * TS, ty * TS, TS, 5); x.fillStyle = 'rgba(200,240,240,.35)'; x.fillRect(tx * TS, ty * TS + 5, TS, 1); }
  }
  // mid-frequency grime: breaks flat floors into blotches the glyph pass can read as texture
  for (const [cell, amt, seed] of [[9, 0.2, 21], [23, 0.45, 22], [70, 0.85, 23]]) {
    const n = mk(Math.ceil(c.width / cell) + 1, Math.ceil(c.height / cell) + 1), nx = n.getContext('2d');
    for (let j = 0; j < n.height; j++) for (let i = 0; i < n.width; i++) { const v = 128 + (hash(i, j, seed) - 0.5) * 255 * amt; nx.fillStyle = `rgb(${v},${v},${v})`; nx.fillRect(i, j, 1, 1); }
    x.save(); x.globalCompositeOperation = 'overlay'; x.imageSmoothingEnabled = true; x.drawImage(n, 0, 0, n.width * cell, n.height * cell); x.restore();
  }
  return relief(c);
}
// shape-from-shading: treat albedo luminance as a height field, light it from the upper left,
// and darken cavities. Flat tiles turn into bevelled stone, stepped stairs, rough rock.
function relief(c, bump = 5, key = [-0.55, -0.65, 0.52]) {
  const W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, W, H), p = d.data;
  const h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255;
  const b = new Float32Array(W * H); // 5x5 box blur for cavity
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const yy = y + v, xx = i + u; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { s += h[yy * W + xx]; n++; } } b[y * W + i] = s / n; }
  const kl = Math.hypot(...key), kx = key[0] / kl, ky = key[1] / kl, kz = key[2] / kl;
  for (let y = 1; y < H - 1; y++) for (let i = 1; i < W - 1; i++) {
    const o = y * W + i, gx = (b[o + 1] - b[o - 1]) * bump, gy = (b[o + W] - b[o - W]) * bump;
    const nl = Math.hypot(gx, gy, 1), nd = (-gx * kx - gy * ky + kz) / nl / kz;
    const cav = Math.max(0, b[o] - h[o]) * 2.2;
    const sh = Math.max(0.35, Math.min(1.7, nd)) * (1 - Math.min(0.6, cav));
    for (let k = 0; k < 3; k++) p[o * 4 + k] = Math.min(255, p[o * 4 + k] * sh);
  }
  x.putImageData(d, 0, 0); return c;
}

// animated liquid surface (water or LCL), drawn every frame on the env layer
function drawLiquid(x, rows, cam, t, ch, base) {
  const tx0 = Math.max(0, cam.x / TS | 0), ty0 = Math.max(0, cam.y / TS | 0);
  for (let ty = ty0; ty < Math.min(rows.length, ty0 + 19); ty++) for (let tx = tx0; tx < Math.min(rows[0].length, tx0 + 32); tx++) {
    if (rows[ty][tx] !== ch) continue;
    const px = tx * TS - cam.x, py = ty * TS - cam.y;
    for (let k = 0; k < 3; k++) {
      const ph = hash(tx, ty, k) * 6.28, sp = 0.6 + hash(ty, tx, k);
      const yy = (hash(tx, ty, k + 5) * 16 + t * sp * 3) % 16;
      const a = 0.25 + 0.25 * Math.sin(t * 1.3 + ph);
      x.fillStyle = `rgba(${base[0]},${base[1]},${base[2]},${a})`;
      x.fillRect(px + (hash(tx, ty, k + 9) * 12 | 0), py + yy, 3 + (hash(ty, tx, k + 2) * 6 | 0), 1);
    }
  }
}

// ---------- props (env layer, world coords, drawn per frame with camera) ----------
const PROPS = {
  // elevated-highway pillar: big cylindrical form, lit from the left
  pillar(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y, w = p.w || 26, h = p.h || 170;
    x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.ellipse(X + w / 2 + 6, Y, w * 0.9, 6, 0, 0, 6.28); x.fill();
    const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, '#5a666e'); g.addColorStop(0.25, '#b8c4cc'); g.addColorStop(0.6, '#56626a'); g.addColorStop(1, '#12181c'); x.fillStyle = g; x.fillRect(X, Y - h, w, h);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (let k = Y - h + 20; k < Y; k += 34) x.fillRect(X, k, w, 2);
    const s = x.createLinearGradient(0, Y - 30, 0, Y); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = s; x.fillRect(X, Y - 30, w, 30); },
  rock(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y, r = p.r || 10;
    const g = x.createRadialGradient(X - r * 0.4, Y - r * 0.9, 1, X, Y - r * 0.5, r * 1.3); g.addColorStop(0, '#9aa6ae'); g.addColorStop(0.5, '#4a565e'); g.addColorStop(1, '#0e1418'); x.fillStyle = g;
    x.beginPath(); x.ellipse(X, Y - r * 0.5, r * 1.2, r * 0.75, 0, 0, 6.28); x.fill(); },
  pole(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(X - 2, Y - 1, 22, 3); x.fillStyle = '#6a645a'; x.fillRect(X, Y - 74, 3, 74); x.fillStyle = '#9a9488'; x.fillRect(X, Y - 74, 1, 74); x.fillStyle = '#fff0c0'; x.fillRect(X + 3, Y - 50, 5, 2); x.fillStyle = '#2a2622'; x.fillRect(X - 9, Y - 70, 21, 2); x.fillRect(X - 6, Y - 62, 15, 2); x.fillStyle = '#4a4a50'; x.fillRect(X + 3, Y - 58, 7, 9); x.fillStyle = '#6a6a70'; x.fillRect(X + 3, Y - 58, 7, 2); },
  phone(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(X - 1, Y - 2, 16, 4); x.fillStyle = '#2a5a44'; x.fillRect(X, Y - 26, 14, 26); x.fillStyle = '#5a8a78'; x.fillRect(X + 2, Y - 22, 10, 14); x.fillStyle = '#1a3a2a'; x.fillRect(X + 4, Y - 18, 6, 8); x.fillStyle = '#e0e0d0'; x.fillRect(X, Y - 28, 14, 3); },
  vending(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(X - 1, Y - 2, 18, 4); x.fillStyle = '#c8ccd4'; x.fillRect(X, Y - 28, 16, 28); x.fillStyle = '#9aa8b8'; x.fillRect(X + 2, Y - 26, 12, 12); for (let i = 0; i < 4; i++) { x.fillStyle = ['#e03030', '#3080e0', '#f0c020', '#30b060'][i]; x.fillRect(X + 3 + i * 3, Y - 23, 2, 4); x.fillRect(X + 3 + i * 3, Y - 17, 2, 2); } x.fillStyle = '#222'; x.fillRect(X + 3, Y - 8, 10, 4); },
  sign(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = '#3a3a3a'; x.fillRect(X + 6, Y - 30, 2, 30); x.fillStyle = '#c03030'; x.beginPath(); x.moveTo(X + 7, Y - 42); x.lineTo(X + 15, Y - 34); x.lineTo(X + 7, Y - 26); x.lineTo(X - 1, Y - 34); x.fill(); x.fillStyle = '#f0f0f0'; x.fillRect(X + 3, Y - 35, 8, 2); },
  bench(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = '#5a3a22'; x.fillRect(X, Y - 8, 24, 3); x.fillRect(X, Y - 13, 24, 2); x.fillStyle = '#2a2a2a'; x.fillRect(X + 2, Y - 5, 2, 5); x.fillRect(X + 20, Y - 5, 2, 5); },
  tank(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(X - 2, Y - 2, 40, 6); x.fillStyle = '#8a9098'; x.fillRect(X, Y - 34, 36, 34); x.fillStyle = '#a8b0b8'; x.fillRect(X, Y - 34, 36, 4); x.fillStyle = '#5a6068'; for (let i = 0; i < 36; i += 6) x.fillRect(X + i, Y - 30, 1, 30); },
  bed(x, p, cam) { const X = p.x - cam.x, Y = p.y - cam.y; x.fillStyle = '#d8dce4'; x.fillRect(X, Y - 40, 26, 40); x.fillStyle = '#f4f6fa'; x.fillRect(X + 3, Y - 38, 20, 8); x.fillStyle = '#b8c0cc'; x.fillRect(X, Y - 26, 26, 22); x.fillStyle = '#8890a0'; x.fillRect(X, Y - 4, 26, 4); },
};

// ---------- ordered dither: posterize a canvas with a 4x4 Bayer matrix (classic pixel-art shading) ----------
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ditherCanvas(c, L = 5) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const o = (y * c.width + i) * 4, b = (BAYER4[(y & 3) * 4 + (i & 3)] + 0.5) / 16; for (let k = 0; k < 3; k++) p[o + k] = Math.min(255, Math.floor(p[o + k] / 255 * L + b) / L * 255); p[o + 3] = p[o + 3] > 127 ? 255 : 0; }
  x.putImageData(d, 0, 0); return c;
}
// Unit-01's head, waist-deep in LCL: painted, then dithered down to pixel art
function evaHeadArt(eyes) {
  const W = 130, H = 200, c = mk(W, H), x = c.getContext('2d'), cx = W / 2;
  const shell = (path) => { x.beginPath(); path(); x.fill(); };
  // helmet silhouette: long, narrow, demonic
  let g = x.createRadialGradient(cx - 22, 70, 6, cx, 100, 90); g.addColorStop(0, '#b894f0'); g.addColorStop(0.45, '#6a44a8'); g.addColorStop(1, '#1c1034'); x.fillStyle = g;
  shell(() => { x.moveTo(cx - 40, 200); x.lineTo(cx - 46, 120); x.quadraticCurveTo(cx - 46, 52, cx, 44); x.quadraticCurveTo(cx + 46, 52, cx + 46, 120); x.lineTo(cx + 40, 200); });
  // horn, slightly swept
  g = x.createLinearGradient(cx - 6, 0, cx + 6, 0); g.addColorStop(0, '#d8c4ff'); g.addColorStop(1, '#5a3a90'); x.fillStyle = g;
  shell(() => { x.moveTo(cx - 6, 52); x.quadraticCurveTo(cx - 4, 20, cx + 2, 2); x.quadraticCurveTo(cx + 3, 24, cx + 6, 52); });
  // visor band and slanted eyes
  x.fillStyle = '#0c0818'; shell(() => { x.moveTo(cx - 40, 92); x.lineTo(cx + 40, 92); x.lineTo(cx + 36, 108); x.lineTo(cx - 36, 108); });
  x.fillStyle = eyes ? '#fff26a' : '#2a2a18';
  shell(() => { x.moveTo(cx - 32, 96); x.lineTo(cx - 10, 99); x.lineTo(cx - 12, 104); x.lineTo(cx - 30, 102); });
  shell(() => { x.moveTo(cx + 32, 96); x.lineTo(cx + 10, 99); x.lineTo(cx + 12, 104); x.lineTo(cx + 30, 102); });
  // green cheek plates and jaw
  g = x.createLinearGradient(0, 110, 0, 190); g.addColorStop(0, '#8af070'); g.addColorStop(1, '#1c5a24'); x.fillStyle = g;
  shell(() => { x.moveTo(cx - 40, 112); x.lineTo(cx - 10, 118); x.lineTo(cx - 4, 176); x.lineTo(cx - 28, 150); });
  shell(() => { x.moveTo(cx + 40, 112); x.lineTo(cx + 10, 118); x.lineTo(cx + 4, 176); x.lineTo(cx + 28, 150); });
  // chin and mouth seam
  g = x.createLinearGradient(0, 120, 0, 196); g.addColorStop(0, '#7a54b8'); g.addColorStop(1, '#22143e'); x.fillStyle = g;
  shell(() => { x.moveTo(cx - 9, 118); x.lineTo(cx + 9, 118); x.lineTo(cx + 6, 194); x.lineTo(cx - 6, 194); });
  x.fillStyle = '#0c0818'; x.fillRect(cx - 7, 150, 14, 2); x.fillRect(cx - 1, 118, 2, 76);
  // rim highlight down the lit edge
  x.strokeStyle = 'rgba(230,220,255,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 45, 130); x.quadraticCurveTo(cx - 45, 56, cx - 4, 46); x.stroke();
  return ditherCanvas(c, 7);
}
