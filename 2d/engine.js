'use strict';
// Engine: virtual 480x270 world -> ASCII/Bayer-dither WebGL pass at native device resolution.
const VW = 320, VH = 180;
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const envC = mk(VW, VH), envX = envC.getContext('2d');   // albedo of the world (gets ASCII'd)
const litC = mk(VW, VH), litX = litC.getContext('2d');   // light map (0.5 = neutral)
const SS = 3; // sprite layer supersampling: characters keep real detail (faces) over the coarse ASCII world
const sprC = mk(VW * SS, VH * SS), sprX = sprC.getContext('2d');   // crisp sprites; alpha 0.78 = emissive
sprX.scale(SS, SS);
[envX, litX, sprX].forEach(x => x.imageSmoothingEnabled = false);

const R = (() => {
  const cv = document.getElementById('screen');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  // Two passes. A: one fragment per glyph cell -> colour + glyph level into a tiny texture.
  // B: per screen pixel, one cell fetch + one atlas fetch + sprite. ~4x fewer texture reads than doing it all per pixel.
  const HEAD = `precision highp float;
uniform sampler2D uEnv,uLit,uSpr,uAtl,uCellT;
uniform vec2 uOut,uOff,uCell,uSh,uGrid;uniform float uScale,uN,uT,uTear,uAb,uFlash,uRed,uDither,uSat;uniform vec3 uTint;
float h(float n){return fract(sin(n)*43758.5453);}
#define B2(a) fract(dot(floor(a),vec2(.5,floor(a).y*.75)))
#define B4(a) (B2(.5*(a))*.25+B2(a))
#define B8(a) (B4(.5*(a))*.25+B2(a))
vec3 lit(vec2 uv){vec3 a=texture2D(uEnv,uv+uSh).rgb;float g=dot(a,vec3(.299,.587,.114));a=mix(vec3(g)*vec3(.8,.96,1.06),a,uSat);vec3 c=a*texture2D(uLit,uv+uSh).rgb*2.;return c/(1.+c*.7)*1.1;}
const vec3 W=vec3(.299,.587,.114);
`;
  const fsA = HEAD + `void main(){
  vec2 c=floor(gl_FragCoord.xy); vec2 vsz=vec2(${VW}.,${VH}.)*uScale;
  vec2 cu=(c+.5)*uCell/vsz, d=uCell/vsz*.3;
  vec3 col=(lit(cu)*2.+lit(cu+d)+lit(cu-d)+lit(cu+vec2(d.x,-d.y))+lit(cu+vec2(-d.x,d.y)))/6.;
  float l=dot(col,W);
  vec2 dx=vec2(uCell.x/vsz.x,0.),dy=vec2(0.,uCell.y/vsz.y);
  float gx=dot(lit(cu+dx)-lit(cu-dx),W), gy=dot(lit(cu+dy)-lit(cu-dy),W);
  float edge=clamp(length(vec2(gx,gy))*2.4,0.,1.);
  float lv=clamp(pow(clamp((l-.03)/.42,0.,1.),.85)+edge*.3+(B8(c)-.5)*uDither,0.,.999);
  gl_FragColor=vec4(col*(1.+edge*.5)*.55,lv);
}`;
  const fsB = HEAD + `void main(){
  vec2 p=vec2(gl_FragCoord.x,uOut.y-gl_FragCoord.y)-uOff;
  vec2 vsz=vec2(${VW}.,${VH}.)*uScale;
  if(p.x<0.||p.y<0.||p.x>=vsz.x||p.y>=vsz.y){gl_FragColor=vec4(0,0,0,1);return;}
  if(uTear>0.){float tt=floor(uT*24.);
    float band=floor(p.y/(uCell.y*(2.+floor(h(tt)*4.))));
    if(h(band*13.7+tt)<uTear*.55) p.x+=(h(band+tt*1.37)-.5)*uTear*vsz.x*.22;
    if(uTear>.6&&h(tt*.3)>.7) p.y+=(h(tt)-.5)*uCell.y*4.;
    p=mod(p,vsz);}
  vec2 c=floor(p/uCell), ip=p-c*uCell;
  vec4 C=texture2D(uCellT,(c+.5)/uGrid); vec3 col=C.rgb/.55; float lv=C.a, l=dot(col,W);
  float m=texture2D(uAtl,vec2((floor(lv*uN)+ip.x/uCell.x)/uN,ip.y/uCell.y)).a;
  vec2 uv=p/vsz;
  vec3 px=lit(uv);
  if(uAb>0.){px.r=lit(uv+vec2(uAb*.006,0.)).r;px.b=lit(uv-vec2(uAb*.006,0.)).b;}
  vec3 pc=mix(col,px,.55);
  vec3 o=pc*.3*smoothstep(.0,.12,l)+pc*m*(.75+1.*l);
  vec4 s=texture2D(uSpr,uv+uSh);
  if(s.a>.5){
    float em=step(s.a,.9);
    vec3 L=texture2D(uLit,uv+uSh).rgb*2.;
    vec3 sl=s.rgb*clamp(L*.9+.55,0.,1.6);
    vec2 q1=vec2(1./${VW}.,1./${VH}.), su=uv+uSh;
    float na=texture2D(uSpr,su+vec2(q1.x,0.)).a+texture2D(uSpr,su-vec2(q1.x,0.)).a+texture2D(uSpr,su+vec2(0.,q1.y)).a+texture2D(uSpr,su-vec2(0.,q1.y)).a;
    sl+=step(na,3.5)*L*.45;
    o=mix(sl,s.rgb*1.15,em);
  }
  vec2 q=uv-.5;
  o*=1.-.75*pow(length(q*vec2(1.,.85))*1.25,2.6);
  o+=(h(dot(p,vec2(12.9,78.2))+uT)-.5)*.025;
  o=mix(o,vec3(dot(o,vec3(.5,.3,.2)))*vec3(1.3,.25,.2),uRed);
  o=pow(max(o,0.),vec3(.85));
  o+=uFlash*uTint;
  gl_FragColor=vec4(o,1.);
}`;
  function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
  const NAMES = ['uEnv', 'uLit', 'uSpr', 'uAtl', 'uCellT', 'uOut', 'uOff', 'uCell', 'uScale', 'uN', 'uT', 'uTear', 'uAb', 'uFlash', 'uRed', 'uTint', 'uDither', 'uSat', 'uSh', 'uGrid'];
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  function prog(fs) { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = {}; NAMES.forEach(n => U[n] = gl.getUniformLocation(pr, n));
    gl.uniform1i(U.uEnv, 0); gl.uniform1i(U.uLit, 1); gl.uniform1i(U.uSpr, 2); gl.uniform1i(U.uAtl, 3); gl.uniform1i(U.uCellT, 4); return { pr, U }; }
  const PA = prog(fsA), PB = prog(fsB);
  function tex(unit, filter) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  const T = [tex(0, gl.LINEAR), tex(1, gl.LINEAR), tex(2, gl.NEAREST), tex(3, gl.NEAREST), tex(4, gl.NEAREST)];
  const fbo = gl.createFramebuffer(); let grid = [1, 1];

  const CHARS = ".:-=+*!vxoeas%&8#@WM";
  let N = 20, scale = 1, off = [0, 0], cell = [6, 9];
  function buildAtlas(cw, chh) {
    const fsz = Math.floor(chh * 0.9), font = `700 ${fsz}px Menlo, Consolas, "DejaVu Sans Mono", "Courier New", monospace`;
    const t = mk(cw, chh), tx = t.getContext('2d', { willReadFrequently: true });
    tx.font = font; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.fillStyle = '#fff';
    const cov = [...CHARS].map(ch => { tx.clearRect(0, 0, cw, chh); tx.fillText(ch, cw / 2, chh / 2 + 1); const d = tx.getImageData(0, 0, cw, chh).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return { ch, s }; }).sort((a, b) => a.s - b.s);
    const pick = []; for (let k = 0; k < N; k++) pick.push(cov[Math.round(k * (cov.length - 1) / (N - 1))].ch);
    const a = mk(cw * N, chh), ax = a.getContext('2d'); ax.font = font; ax.textAlign = 'center'; ax.textBaseline = 'middle'; ax.fillStyle = '#fff';
    pick.forEach((ch, i) => ax.fillText(ch, i * cw + cw / 2, chh / 2 + 1));
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T[3]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
  }
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1); // ponytail: DPR capped at 2; glyphs are 7+ device px so 3x buys nothing
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    scale = Math.min(cv.width / VW, cv.height / VH);
    off = [Math.floor((cv.width - VW * scale) / 2), Math.floor((cv.height - VH * scale) / 2)];
    const cw = Math.max(5, Math.round(scale * 1.55)); cell = [cw, Math.round(cw * 1.6)];
    buildAtlas(cell[0], cell[1]);
    grid = [Math.ceil(VW * scale / cell[0]), Math.ceil(VH * scale / cell[1])];
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, T[4]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grid[0], grid[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[4], 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // let the DOM overlay match the letterboxed game area
    const ui = document.getElementById('ui'); const s = scale / dpr;
    Object.assign(ui.style, { left: off[0] / dpr + 'px', top: off[1] / dpr + 'px', width: VW * s + 'px', height: VH * s + 'px', fontSize: (s * 4.2) + 'px' });
  }
  addEventListener('resize', resize); resize();
  function up(unit, c) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T[unit]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
  function present(f) {
    up(0, envC); up(1, litC); up(2, sprC);
    const sub = f.sub || [0, 0];
    for (const { pr, U } of [PA, PB]) {
      gl.useProgram(pr);
      gl.uniform2f(U.uOut, cv.width, cv.height); gl.uniform2f(U.uOff, off[0], off[1]); gl.uniform2f(U.uCell, cell[0], cell[1]); gl.uniform2f(U.uGrid, grid[0], grid[1]);
      gl.uniform1f(U.uScale, scale); gl.uniform1f(U.uN, N); gl.uniform1f(U.uT, f.t); gl.uniform1f(U.uTear, f.tear || 0);
      gl.uniform1f(U.uAb, f.ab || 0); gl.uniform1f(U.uFlash, f.flash || 0); gl.uniform1f(U.uRed, f.red || 0);
      gl.uniform3fv(U.uTint, f.tint || [1, 1, 1]); gl.uniform1f(U.uDither, f.dither ?? 0.07); gl.uniform2f(U.uSh, sub[0] / VW, sub[1] / VH); gl.uniform1f(U.uSat, f.sat ?? 0.32);
      if (pr === PA.pr) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, grid[0], grid[1]); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  return { present, cv };
})();

// ---------- input ----------
const keys = {}, hit = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!keys[k]) hit[k] = true; keys[k] = true; if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault(); A.start(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('pointerdown', () => { A.start(); hit['pointer'] = true; });
const pressed = (...ks) => ks.some(k => hit[k]);
const held = (...ks) => ks.some(k => keys[k]);
function clearHits() { for (const k in hit) delete hit[k]; }

// ---------- audio (all synthesized) ----------
const A = (() => {
  let ac = null, master, music, sfxG, nodes = {};
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0.5; music.connect(master);
    sfxG = ac.createGain(); sfxG.gain.value = 0.7; sfxG.connect(master);
    if (pending) { const p = pending; pending = null; p(); }
  }
  let pending = null;
  function noiseBuf(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function stopLoop(name, fade = 1.5) { const n = nodes[name]; if (!n) return; n.g.gain.setTargetAtTime(0, ac.currentTime, fade / 3); setTimeout(() => n.stop.forEach(s => { try { s.stop(); } catch (e) { } }), fade * 1000 + 200); delete nodes[name]; }
  // choral pad: saw voices through vowel formants
  function choir(notes, vol = 0.12) {
    if (!ac) { pending = () => choir(notes, vol); return; }
    stopLoop('choir');
    const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, 2); g.connect(music);
    const stop = [];
    const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 4;
    const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1100; f2.Q.value = 6;
    const rev = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 4, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
    rev.buffer = ir; f1.connect(rev); f2.connect(rev); rev.connect(g); f1.connect(g);
    notes.forEach((hz, i) => { for (let v = 0; v < 3; v++) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = (v - 1) * 9 + Math.random() * 4; const lfo = ac.createOscillator(); lfo.frequency.value = 0.1 + Math.random() * 0.2; const lg = ac.createGain(); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune); const og = ac.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(f1); og.connect(f2); o.start(); lfo.start(); stop.push(o, lfo); } });
    nodes.choir = { g, stop };
  }
  // cicadas: the sound of a Tokyo-3 summer that never ends
  function cicadas(on, vol = 0.05) {
    if (!ac) { if (on) pending = () => cicadas(on, vol); return; }
    if (!on) return stopLoop('cic', 2);
    if (nodes.cic) return;
    const src = ac.createBufferSource(); src.buffer = noiseBuf(2); src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4800; bp.Q.value = 3;
    const am = ac.createGain(); am.gain.value = 0;
    const lfo = ac.createOscillator(); lfo.frequency.value = 38; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
    const sw = ac.createOscillator(); sw.frequency.value = 0.13; const sg = ac.createGain(); sg.gain.value = 0.4; sw.connect(sg); sg.connect(am.gain);
    const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, 1);
    src.connect(bp); bp.connect(am); am.connect(g); g.connect(sfxG); src.start(); lfo.start(); sw.start();
    nodes.cic = { g, stop: [src, lfo, sw] };
  }
  function siren(on) {
    if (!ac) return;
    if (!on) return stopLoop('siren', 0.5);
    if (nodes.siren) return;
    const o = ac.createOscillator(); o.type = 'square'; const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 1.2; const lg = ac.createGain(); lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency); o.frequency.value = 740;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; const g = ac.createGain(); g.gain.value = 0.035;
    o.connect(f); f.connect(g); g.connect(sfxG); o.start(); lfo.start(); nodes.siren = { g, stop: [o, lfo] };
  }
  function sfx(name, vol = 1) {
    if (!ac) return; const t = ac.currentTime; const g = ac.createGain(); g.connect(sfxG);
    const env = (a, d, v) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const noise = (d, type, f0, f1, q = 1) => { const s = ac.createBufferSource(); s.buffer = noiseBuf(d + 0.1); const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f); f.connect(g); s.start(t); s.stop(t + d + 0.1); };
    const tone = (d, type, f0, f1) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.05); };
    switch (name) {
      case 'tick': env(0.001, 0.03, 0.05); tone(0.03, 'square', 1400, 1200); break;
      case 'blip': env(0.002, 0.12, 0.12); tone(0.12, 'sine', 880, 660); break;
      case 'slash': env(0.005, 0.25, 0.5); noise(0.25, 'bandpass', 3000, 600, 2); break;
      case 'shot': env(0.002, 0.12, 0.4); noise(0.12, 'lowpass', 4000, 300); break;
      case 'hit': env(0.002, 0.5, 0.9); noise(0.5, 'lowpass', 900, 60); tone(0.4, 'sine', 90, 30); break;
      case 'boom': env(0.01, 2.6, 1); noise(2.6, 'lowpass', 1200, 30); tone(2, 'sine', 60, 20); break;
      case 'field': env(0.05, 0.8, 0.25); tone(0.8, 'triangle', 220, 440); noise(0.8, 'bandpass', 2000, 6000, 8); break;
      case 'clang': env(0.002, 1.8, 0.6); tone(1.8, 'square', 110, 105); noise(0.4, 'highpass', 2000, 1500); break;
      case 'roar': env(0.2, 2.2, 0.9); tone(2.2, 'sawtooth', 70, 45); noise(2.2, 'bandpass', 400, 200, 3); break;
      case 'beam': env(0.05, 1.4, 0.7); tone(1.4, 'sawtooth', 1600, 80); noise(1.4, 'bandpass', 5000, 300, 2); break;
      case 'step': env(0.005, 0.5, 0.6); tone(0.5, 'sine', 55, 30); noise(0.2, 'lowpass', 300, 50); break;
      case 'heart': env(0.01, 0.25, 0.5); tone(0.25, 'sine', 60, 40); break;
      case 'phone': env(0.01, 0.6, 0.08); tone(0.6, 'sine', 480, 480); break;
      case 'alarm': env(0.01, 0.5, 0.2); tone(0.5, 'square', 960, 940); break;
    }
  }
  return { start, choir, cicadas, siren, sfx, stopChoir: () => ac && stopLoop('choir', 3), get on() { return !!ac; } };
})();
