import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOMS, DOORS, SOLIDS, TOKENS, ITEMS, EXHIBITS, BIBLIOGRAPHY, MEDIA_CREDITS, EQ, SWBATS, EFFACTS, EFFACT_AUDIO, TESTS } from './content.js?v=2.4';
import { IMAGES } from './images.js?v=2.4';
import LOBBY_EXR from './lobby.exr.js';

const CFG = window.MUSEUM_CONFIG || {};
// phones / tablets: on-screen joystick, drag to look, tap to open (no pointer lock), landscape only
let TOUCH = false;
function enableTouch(e) {
  if (TOUCH) return; TOUCH = true; document.body.classList.add('touch'); showPause(false); lookHint(false);
  // a touchscreen tap on a computer switches to touch mode too: say so, and how to get back
  if ((e?.type === 'touchstart' || e?.pointerType === 'touch') && matchMedia('(any-pointer: fine)').matches) toast('Touch mode on · move the mouse (or press <b>H</b>) to go back to mouse & keyboard', 4200);
}
addEventListener('touchstart', enableTouch, { once: true, passive: true });
function disableTouch() {
  if (!TOUCH) return; TOUCH = false; document.body.classList.remove('touch');
  joy.x = joy.y = 0; joy.id = null; $('#joy i').style.transform = '';
  addEventListener('touchstart', enableTouch, { once: true, passive: true }); // the next touch switches back again
  toast('Mouse & keyboard mode · click to look around', 2400); lookHint(true);
}
// moving a real mouse goes straight back to mouse & keyboard (a finger or a pen never counts; a twitch of a few pixels doesn't either)
let mouseTravel = 0;
addEventListener('pointermove', (e) => { if (!TOUCH || e.pointerType !== 'mouse') { mouseTravel = 0; return; } mouseTravel += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (mouseTravel > 24) { mouseTravel = 0; disableTouch(); } }, { passive: true });
const closeHint = () => TOUCH ? 'Tap outside to close' : 'Q · × · or click outside';
const $ = (s) => document.querySelector(s);
const SANS = '"Poppins", system-ui, sans-serif';
const SERIF = '"Playfair Display", Georgia, serif';
const T = 3;            // tile size (m)
const LW = 5.2;         // lower wall band (wainscot + panel)
const WH = 11;          // ceiling height
const DOOR_H = 4.4;     // doorway height
const EYE = 1.62;
const GW = 75, GH = 24;

// ═════════════════════════ GRID ═════════════════════════
const grid = Array.from({ length: GH }, () => new Array(GW).fill(0));
const roomGrid = Array.from({ length: GH }, () => new Array(GW).fill(null));
for (const [key, r] of Object.entries(ROOMS)) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { grid[y][x] = 1; roomGrid[y][x] = key; }
for (const d of DOORS) for (const [x, y] of d.tiles) { grid[y][x] = 1; roomGrid[y][x] = 'hall'; }
for (const [x, y] of SOLIDS) grid[y][x] = 2;
const SPEAK_DOOR = { x: (ROOMS.speak.x0 + ROOMS.speak.x1 + 1) / 2 * T, z: (ROOMS.w5.y1 + 1) * T }; // where Room 5 opens into the Speakeasy
const isOpen = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && grid[y][x] > 0;
const walkable = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && grid[y][x] === 1;

const tileCenter = (x, y) => new THREE.Vector3(x * T + T / 2, 0, y * T + T / 2);
const roomCenter = (r) => [(r.x0 + (r.x1 - r.x0 + 1) / 2) * T, (r.y0 + (r.y1 - r.y0 + 1) / 2) * T];
function wallPose(x, y, side, off = 0.02) {
  const c = tileCenter(x, y);
  if (side === 'N') return { pos: new THREE.Vector3(c.x, 0, y * T + off), rot: 0 };
  if (side === 'S') return { pos: new THREE.Vector3(c.x, 0, (y + 1) * T - off), rot: Math.PI };
  if (side === 'W') return { pos: new THREE.Vector3(x * T + off, 0, c.z), rot: Math.PI / 2 };
  return { pos: new THREE.Vector3((x + 1) * T - off, 0, c.z), rot: -Math.PI / 2 };
}
const ni = (a) => a.map((g) => (g.index ? g.toNonIndexed() : g));

// ═════════════════════════ RENDERER (lightweight: no post-processing, no shadows) ═════════════════════════
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
renderer.setSize(innerWidth, innerHeight, false); // the canvas's CSS size (fixed, full screen) is the truth; fitRenderer keeps the buffer matching it
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85; // "golden hour" (owner pick from four brighter mockups)
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('#stage').appendChild(renderer.domElement);
const ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy());

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0e0c0a');
scene.fog = new THREE.Fog('#4a3020', 34, 130);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 260);
camera.rotation.order = 'YXZ';

// ── Game-mode old-film look, patched straight into every material's shader (no extra render passes):
//    sepia + grain + flicker + vertical scratches + heavy vignette. Coins (noSepia) stay clean.
const SEPIA = { value: 0 }, FTIME = { value: 0 }, FRES = { value: new THREE.Vector2(innerWidth, innerHeight) };
const patched = new WeakSet();
function patchMaterial(m) {
  if (!m || patched.has(m) || m.userData.noSepia) return; patched.add(m);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSepia = SEPIA; sh.uniforms.uFTime = FTIME; sh.uniforms.uFRes = FRES;
    sh.fragmentShader = 'uniform float uSepia; uniform float uFTime; uniform vec2 uFRes;\nfloat fh(float n) { return fract(sin(n) * 43758.5453); }\n' + sh.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      gl_FragColor.rgb *= mix(0.6, 1.0, smoothstep(0.92, 0.32, length((gl_FragCoord.xy / uFRes - 0.5) * vec2(1.0, 0.8)))); // soft lens vignette
      if (uSepia > 0.002) {
        float l = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)); vec3 sp = vec3(l) * vec3(1.07, 0.97, 0.80); sp = (sp - 0.5) * 1.1 + 0.5;
        vec2 uv = gl_FragCoord.xy / uFRes; float fr = floor(uFTime * 18.0);
        sp += (fh(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + fr * 7.13) - 0.5) * 0.17;
        sp *= 1.0 + (fh(fr * 91.7) - 0.5) * 0.14;
        for (int i = 0; i < 3; i++) { float fi = float(i); float sx = fh(fr * 0.37 + fi * 17.1 + floor(uFTime * 3.0 + fi)) ; float on = step(0.45, fh(floor(uFTime * 6.0) * 3.3 + fi * 5.1));
          float d = abs(uv.x - sx) * uFRes.x; sp = mix(sp, vec3(0.93, 0.86, 0.72), on * smoothstep(1.6, 0.2, d) * (0.35 + 0.35 * fh(gl_FragCoord.y * 0.02 + fr))); }
        float dust = step(0.9993, fh(dot(floor(gl_FragCoord.xy / 3.0), vec2(3.7, 9.1)) + fr)); sp = mix(sp, vec3(0.08, 0.06, 0.04), dust * 0.8);
        sp *= mix(0.28, 1.0, smoothstep(0.82, 0.28, length((uv - 0.5) * vec2(1.0, 0.85))));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sp, uSepia);
      }`);
  };
  m.customProgramCacheKey = () => 'film';
  m.needsUpdate = true;
}
const patchTree = (o) => o.traverse((c) => { if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(patchMaterial); });

// ═════════════════════════ LOADING ═════════════════════════
const manager = new THREE.LoadingManager();
let loadTotal = 1, loadDone = 0;
manager.onProgress = (_u, done, total) => { loadDone = done; loadTotal = total; if (!ready) loadingAt(done / total); };
// the landing page's Enter button stays greyed (filling up) until the museum is ready
let ready = false;
function loadingAt(f) { const b = $('#enter-btn'), p = Math.min(99, Math.round(100 * f)); b.style.setProperty('--p', p + '%'); b.firstChild.textContent = `Opening the doors · ${p}%`; }
const texLoader = new THREE.TextureLoader(manager);
function tex(url, srgb = true) { const t = texLoader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const imgLoad = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });

// ═════════════════════════ CANVAS HELPERS ═════════════════════════
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function canvasTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function heightToNormal(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const out = mkCanvas(w, h), octx = out.getContext('2d'), od = octx.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    od.data[i] = (-dx / l * 0.5 + 0.5) * 255; od.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; od.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; od.data[i + 3] = 255;
  }
  octx.putImageData(od, 0, 0); return out;
}
function wrapText(ctx, text, maxW) { const words = String(text).split(' '); const lines = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
function goldGrad(ctx, y0, y1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#f6e2a0'); g.addColorStop(0.45, '#d4ad55'); g.addColorStop(0.55, '#b08a38'); g.addColorStop(1, '#efd28a'); return g; }
function shade(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }

// ═════════════════════════ MATERIALS ═════════════════════════
let woodImg, noiseImg, damaskImg, stuccoImg;
const M = {};
const WALL = { cw: 512, ch: 1024 };
const bands = { crown: [0, 0.04], frieze: [0.04, 0.1], plaster: [0.1, 0.655], rail: [0.655, 0.685], wains: [0.685, 0.955], base: [0.955, 1] };
// remap an image to grey levels lo..hi (so a texture can be tinted per room with 'multiply')
function levels(img, lo, hi) {
  const c = mkCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, L = [];
  for (let i = 0; i < p.length; i += 4) { p[i] = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; if (!(i % 64)) L.push(p[i]); }
  L.sort((a, b) => a - b); const mn = L[(L.length * 0.03) | 0], mx = L[(L.length * 0.97) | 0]; // ignore outliers in the weave
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 * (lo + (hi - lo) * Math.min(1, Math.max(0, (p[i] - mn) / Math.max(1, mx - mn))));
  g.putImageData(d, 0, 0); return c;
}
// damask wallpaper (Poly Haven "floral jacquard", CC0) filling the plaster panel: ~1.5 m repeat
function damask(g, y0, y1, alpha = 1) {
  const pat = g.createPattern(damaskImg, 'repeat'); pat.setTransform(new DOMMatrix().translate(0, y0).scale(0.5));
  g.save(); g.globalAlpha = alpha; g.fillStyle = pat; g.fillRect(0, y0, WALL.cw, y1 - y0); g.restore();
}
function buildWallShared() {
  const { cw, ch } = WALL, hc = mkCanvas(cw / 2, ch / 2), h = hc.getContext('2d'); h.scale(0.5, 0.5);
  const mr = mkCanvas(cw / 4, ch / 4), m = mr.getContext('2d'); m.scale(0.25, 0.25);
  const Y = (k, i) => bands[k][i] * ch;
  h.fillStyle = '#808080'; h.fillRect(0, 0, cw, ch); h.globalAlpha = 0.18; h.drawImage(noiseImg, 0, 0, cw, ch); h.globalAlpha = 1;
  const stepped = (y0, y1, n) => { for (let i = 0; i < n; i++) { const v = 150 + (i % 2 ? 40 : 90); h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(0, y0 + (y1 - y0) * i / n, cw, (y1 - y0) / n); } };
  stepped(Y('crown', 0), Y('crown', 1), 3);
  h.fillStyle = '#9a9a9a'; h.fillRect(0, Y('frieze', 0), cw, Y('frieze', 1) - Y('frieze', 0)); h.strokeStyle = '#dcdcdc'; h.lineWidth = 6;
  for (let x = -32; x < cw + 64; x += 64) { h.beginPath(); h.moveTo(x, Y('frieze', 1) - 10); h.lineTo(x + 32, Y('frieze', 0) + 10); h.lineTo(x + 64, Y('frieze', 1) - 10); h.stroke(); }
  damask(h, Y('plaster', 0), Y('plaster', 1), 0.55);
  h.strokeStyle = '#4a4a4a'; h.lineWidth = 8; h.strokeRect(46, Y('plaster', 0) + 46, cw - 92, Y('plaster', 1) - Y('plaster', 0) - 92);
  h.fillStyle = '#b0b0b0'; h.fillRect(0, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0)); h.fillRect(cw - 14, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0));
  stepped(Y('rail', 0), Y('rail', 1), 3);
  const wy0 = Y('wains', 0), wy1 = Y('wains', 1); h.fillStyle = '#707070'; h.fillRect(0, wy0, cw, wy1 - wy0);
  for (let i = 0; i < 18; i++) { const v = 112 + i * 5; h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(40 + i, wy0 + 30 + i, cw - 80 - 2 * i, wy1 - wy0 - 60 - 2 * i); }
  stepped(Y('base', 0), Y('base', 1), 2);
  m.fillStyle = 'rgb(0,235,0)'; m.fillRect(0, 0, cw, ch); m.fillStyle = 'rgb(0,90,255)';
  ['crown', 'rail'].forEach((k) => m.fillRect(0, Y(k, 0), cw, Y(k, 1) - Y(k, 0)));
  m.fillRect(0, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0)); m.fillRect(cw - 14, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0));
  m.fillStyle = 'rgb(0,130,0)'; m.fillRect(0, wy0, cw, wy1 - wy0);
  return { normal: canvasTex(heightToNormal(hc, 3), false), mr: canvasTex(mr, false) };
}
function buildWallColor(tint, accent) {
  const { cw, ch } = WALL, c = mkCanvas(cw, ch), g = c.getContext('2d'), Y = (k, i) => bands[k][i] * ch;
  g.fillStyle = tint; g.fillRect(0, 0, cw, ch);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.25; g.drawImage(noiseImg, 0, 0, cw, ch); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = goldGrad(g, Y('crown', 0), Y('crown', 1)); g.fillRect(0, 0, cw, Y('crown', 1));
  g.fillStyle = shade(tint, 0.7); g.fillRect(0, Y('frieze', 0), cw, Y('frieze', 1) - Y('frieze', 0));
  g.strokeStyle = accent; g.lineWidth = 6; for (let x = -32; x < cw + 64; x += 64) { g.beginPath(); g.moveTo(x, Y('frieze', 1) - 10); g.lineTo(x + 32, Y('frieze', 0) + 10); g.lineTo(x + 64, Y('frieze', 1) - 10); g.stroke(); }
  { const y0 = Y('plaster', 0), y1 = Y('plaster', 1); damask(g, y0, y1); g.globalCompositeOperation = 'multiply'; g.fillStyle = shade(tint, 1.6); g.fillRect(0, y0, cw, y1 - y0); g.globalCompositeOperation = 'source-over'; }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 8; g.strokeRect(46, Y('plaster', 0) + 46, cw - 92, Y('plaster', 1) - Y('plaster', 0) - 92);
  g.strokeStyle = accent; g.lineWidth = 4; g.strokeRect(58, Y('plaster', 0) + 58, cw - 116, Y('plaster', 1) - Y('plaster', 0) - 116);
  g.lineWidth = 2; g.globalAlpha = 0.6; g.strokeRect(76, Y('plaster', 0) + 76, cw - 152, Y('plaster', 1) - Y('plaster', 0) - 152); g.globalAlpha = 1;
  { // a small gold Art Deco fan in each corner of the panel frame
    const x0 = 58, x1 = cw - 58, y0 = Y('plaster', 0) + 58, y1 = Y('plaster', 1) - 58; g.strokeStyle = accent; g.fillStyle = accent; g.lineWidth = 3;
    for (const [x, y, a0] of [[x0, y0, 0], [x1, y0, Math.PI / 2], [x1, y1, Math.PI], [x0, y1, Math.PI * 1.5]]) {
      g.save(); g.translate(x, y); g.rotate(a0);
      for (let i = 1; i < 6; i++) { const a = Math.PI / 2 * i / 6; g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); g.stroke(); }
      g.beginPath(); g.arc(0, 0, 54, 0, Math.PI / 2); g.stroke(); g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  g.fillStyle = goldGrad(g, 0, 40); g.fillRect(0, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0)); g.fillRect(cw - 14, Y('plaster', 0), 14, Y('plaster', 1) - Y('plaster', 0));
  g.fillStyle = goldGrad(g, Y('rail', 0), Y('rail', 1)); g.fillRect(0, Y('rail', 0), cw, Y('rail', 1) - Y('rail', 0));
  const wy0 = Y('wains', 0), wy1 = Y('wains', 1); g.save(); g.beginPath(); g.rect(0, wy0, cw, wy1 - wy0); g.clip();
  g.drawImage(woodImg, 0, 0, 1024, 512, 0, wy0, cw * 2, (wy1 - wy0) * 2); g.fillStyle = 'rgba(30,20,12,0.6)'; g.fillRect(0, wy0, cw, wy1 - wy0);
  g.strokeStyle = 'rgba(255,220,160,0.25)'; g.lineWidth = 3; g.strokeRect(58, wy0 + 48, cw - 116, wy1 - wy0 - 96); g.restore();
  g.fillStyle = '#2a1c12'; g.fillRect(0, Y('base', 0), cw, ch - Y('base', 0));
  return canvasTex(c);
}
// Upper wall (5.2 m → 11 m), one 3 m bay per tile: Art Deco plaster - a dentil cornice, fluted gold-edged pilasters with stepped capitals,
// a sunburst fan and keystone over a deep-set arched clerestory window, a sill panel with a diamond, and a chevron frieze above the rail
function buildUpperWall(tint) {
  const w = 512, h = 1024, c = mkCanvas(w, h), g = c.getContext('2d'), e = mkCanvas(w, h), eg = e.getContext('2d');
  const base = new THREE.Color(tint).lerp(new THREE.Color('#bdb3a2'), 0.1).multiplyScalar(1.05); // matches the damask panel below so there's no step at the rail
  const hex = (k) => '#' + base.clone().multiplyScalar(k).getHexString(), gold = '#d8b25c', goldDim = 'rgba(216,178,92,0.55)';
  g.fillStyle = hex(1); g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply'; { const p = g.createPattern(stuccoImg, 'repeat'); p.setTransform(new DOMMatrix().scale(0.5)); g.fillStyle = p; } g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.14; g.drawImage(noiseImg, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // cornice: gold band, dentil row, fine gold line
  g.fillStyle = goldGrad(g, 0, 40); g.fillRect(0, 0, w, 24);
  g.fillStyle = hex(0.55); g.fillRect(0, 24, w, 30); g.fillStyle = hex(1.35); for (let x = 4; x < w; x += 24) g.fillRect(x, 28, 14, 20);
  g.fillStyle = gold; g.fillRect(0, 54, w, 4);
  // frieze above the rail: darker band of gold chevrons between two gold lines
  const fy0 = h - 92, fy1 = h - 18; g.fillStyle = hex(0.62); g.fillRect(0, fy0, w, fy1 - fy0);
  g.strokeStyle = goldDim; g.lineWidth = 4; g.beginPath(); for (let x = -32; x < w + 64; x += 64) { g.moveTo(x, fy1 - 14); g.lineTo(x + 32, fy0 + 14); g.lineTo(x + 64, fy1 - 14); } g.stroke();
  g.fillStyle = gold; g.fillRect(0, fy0 - 4, w, 5); g.fillRect(0, fy1, w, 4); g.fillStyle = goldGrad(g, h - 14, h); g.fillRect(0, h - 14, w, 14);
  // pilasters: half of one on each edge, so neighbouring bays join into a full fluted pilaster
  for (const [x0, dir] of [[0, 1], [w, -1]]) {
    const pw = 40, X = (d) => x0 + dir * d, rect = (a, b, y, hh) => g.fillRect(Math.min(X(a), X(b)), y, Math.abs(b - a), hh);
    g.fillStyle = hex(0.78); rect(0, pw, 58, fy0 - 62);
    g.fillStyle = hex(0.58); for (const f of [8, 20, 32]) rect(f, f + 5, 120, fy0 - 160);
    g.fillStyle = gold; rect(pw - 3, pw, 58, fy0 - 62);
    g.fillStyle = goldGrad(g, 58, 120); rect(0, pw + 10, 62, 12); rect(0, pw + 6, 74, 10); rect(0, pw + 2, 84, 8); // stepped capital
    g.fillStyle = goldGrad(g, fy0 - 40, fy0); rect(0, pw + 6, fy0 - 30, 26); // plinth
  }
  // window: deep-set arch with a dark reveal, gold moulding, keystone and a sunburst fan above
  const wx = 150, ww = w - 300, wy = 250, wh = 520, cx = wx + ww / 2, r = ww / 2;
  const arch = (ctx, k) => { ctx.beginPath(); ctx.moveTo(wx - k, wy + wh + k * 0.3); ctx.lineTo(wx - k, wy + r); ctx.arc(cx, wy + r, r + k, Math.PI, 0); ctx.lineTo(wx + ww + k, wy + wh + k * 0.3); ctx.closePath(); };
  g.fillStyle = hex(0.5); arch(g, 26); g.fill();
  g.strokeStyle = gold; g.lineWidth = 5; arch(g, 26); g.stroke(); g.strokeStyle = goldDim; g.lineWidth = 2; arch(g, 36); g.stroke();
  g.save(); g.translate(cx, wy + r); g.strokeStyle = goldDim; g.lineWidth = 3;
  for (let i = 1; i < 12; i++) { const a = Math.PI + Math.PI * i / 12; g.beginPath(); g.moveTo(Math.cos(a) * (r + 46), Math.sin(a) * (r + 46)); g.lineTo(Math.cos(a) * (r + 96 + (i % 2 ? 0 : 26)), Math.sin(a) * (r + 96 + (i % 2 ? 0 : 26))); g.stroke(); }
  g.beginPath(); g.arc(0, 0, r + 128, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.restore();
  g.fillStyle = goldGrad(g, wy - 40, wy + 20); g.beginPath(); g.moveTo(cx - 18, wy - 38); g.lineTo(cx + 18, wy - 38); g.lineTo(cx + 11, wy + 4); g.lineTo(cx - 11, wy + 4); g.closePath(); g.fill();
  g.fillStyle = '#7e715a'; arch(g, 0); g.fill(); g.strokeStyle = '#b08a38'; g.lineWidth = 8; arch(g, 0); g.stroke();
  g.strokeStyle = 'rgba(150,115,50,0.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, wy + 16); g.lineTo(cx, wy + wh); for (let y = wy + 170; y < wy + wh; y += 120) { g.moveTo(wx, y); g.lineTo(wx + ww, y); } g.stroke();
  g.save(); g.translate(cx, wy + r); g.lineWidth = 3; for (let i = 1; i < 6; i++) { const a = Math.PI + Math.PI * i / 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } g.restore(); // fanlight glazing bars
  g.fillStyle = goldGrad(g, wy + wh, wy + wh + 20); g.fillRect(wx - 44, wy + wh + 8, ww + 88, 14); // sill
  // sill panel: recessed rectangle with a gold diamond
  const py0 = wy + wh + 40, py1 = fy0 - 22; g.fillStyle = hex(0.7); g.fillRect(wx - 20, py0, ww + 40, py1 - py0);
  g.strokeStyle = goldDim; g.lineWidth = 3; g.strokeRect(wx - 10, py0 + 10, ww + 20, py1 - py0 - 20);
  g.fillStyle = goldDim; g.beginPath(); const my = (py0 + py1) / 2; g.moveTo(cx, my - 30); g.lineTo(cx + 46, my); g.lineTo(cx, my + 30); g.lineTo(cx - 46, my); g.closePath(); g.fill();
  // eases darker toward the ceiling
  g.globalCompositeOperation = 'multiply'; { const fade = g.createLinearGradient(0, h, 0, 0); for (let i = 0; i <= 8; i++) { const v = Math.round(255 * (1 - 0.45 * Math.pow(i / 8, 1.4))); fade.addColorStop(i / 8, `rgb(${v},${v},${v})`); } g.fillStyle = fade; g.fillRect(0, 0, w, h); } g.globalCompositeOperation = 'source-over';
  eg.fillStyle = '#000'; eg.fillRect(0, 0, w, h); eg.fillStyle = '#c8b48e'; arch(eg, 0); eg.fill();
  eg.fillStyle = '#2a2010'; eg.fillRect(0, 0, w, 24); eg.fillRect(0, h - 14, w, 14); // a faint glint on the gold bands
  return { map: canvasTex(c), emissive: canvasTex(e) };
}
function buildCeiling() {
  const s = 512, c = mkCanvas(s, s), g = c.getContext('2d'), hc = mkCanvas(128, 128), h = hc.getContext('2d');
  g.fillStyle = '#f3ead6'; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.2; g.drawImage(noiseImg, 0, 0, s, s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#e2d6bb'; g.fillRect(70, 70, s - 140, s - 140); g.fillStyle = '#ece1c8'; g.fillRect(110, 110, s - 220, s - 220);
  g.strokeStyle = goldGrad(g, 0, s); g.lineWidth = 6; g.strokeRect(118, 118, s - 236, s - 236);
  g.save(); g.translate(s / 2, s / 2); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(14, 0); g.lineTo(60, 0); g.stroke(); } g.restore();
  h.fillStyle = '#d0d0d0'; h.fillRect(0, 0, 128, 128); for (let i = 0; i < 10; i++) { const v = 200 - i * 14; h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(17 + i, 17 + i, 94 - 2 * i, 94 - 2 * i); }
  return { map: canvasTex(c), normal: canvasTex(heightToNormal(hc, 3), false) };
}
function buildCarpet(base, accent) {
  const s = 512, c = mkCanvas(s, s), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.4; g.drawImage(noiseImg, 0, 0, s, s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.strokeStyle = accent; g.lineWidth = 5; g.globalAlpha = 0.75; g.save(); g.translate(s / 2, s / 2);
  for (let r = 40; r < 260; r += 55) { g.beginPath(); g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.stroke(); }
  g.restore(); g.globalAlpha = 1; return canvasTex(c);
}
function buildRunner(base, accent) {
  const w = 256, h = 1024, c = mkCanvas(w, h), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; g.drawImage(noiseImg, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = accent; g.fillRect(14, 0, 8, h); g.fillRect(w - 22, 0, 8, h); g.fillRect(30, 0, 3, h); g.fillRect(w - 33, 0, 3, h);
  g.strokeStyle = accent; g.lineWidth = 4; g.globalAlpha = 0.85;
  for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(w / 2, y + 14); g.lineTo(w - 50, y + 64); g.lineTo(w / 2, y + 114); g.lineTo(50, y + 64); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(w / 2, y + 40); g.lineTo(w - 90, y + 64); g.lineTo(w / 2, y + 88); g.lineTo(90, y + 64); g.closePath(); g.stroke(); }
  g.globalAlpha = 1; return canvasTex(c);
}
// oak library card catalog front: rows of small drawers, each with a brass label holder and pull
function buildCatalog() {
  const w = 1024, h = 512, c = mkCanvas(w, h), g = c.getContext('2d');
  g.drawImage(woodImg, 0, 0, w, h); g.fillStyle = 'rgba(40,24,12,0.55)'; g.fillRect(0, 0, w, h);
  const cols = 8, rows = 5, m = 14, dw = (w - 2 * m) / cols, dh = (h - 2 * m) / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = m + k * dw, y = m + r * dh;
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x, y, dw, dh);
    g.drawImage(woodImg, (k * 97) % 600, (r * 53) % 300, 300, 150, x + 4, y + 4, dw - 8, dh - 8); g.fillStyle = 'rgba(52,32,16,0.5)'; g.fillRect(x + 4, y + 4, dw - 8, dh - 8);
    g.strokeStyle = 'rgba(255,220,170,0.18)'; g.lineWidth = 2; g.strokeRect(x + 7, y + 7, dw - 14, dh - 14);
    g.fillStyle = goldGrad(g, y + 18, y + 44); g.fillRect(x + dw / 2 - 30, y + 18, 60, 26); g.fillStyle = '#efe4c8'; g.fillRect(x + dw / 2 - 25, y + 22, 50, 18);
    g.fillStyle = '#3a2a14'; g.font = `600 13px ${SANS}`; g.textAlign = 'center'; g.fillText(String.fromCharCode(65 + ((r * cols + k) % 26)), x + dw / 2, y + 36);
    g.beginPath(); g.arc(x + dw / 2, y + dh - 26, 9, 0, Math.PI * 2); g.fillStyle = goldGrad(g, y + dh - 36, y + dh - 16); g.fill();
  }
  return canvasTex(c);
}
// smooth glow falloff (1 - r²)³ - no visible ring or edge, even when added on top of a dark wall
function radialTex() { const s = 256, c = mkCanvas(s, s), g = c.getContext('2d'), gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); for (let i = 0; i <= 24; i++) { const r = i / 24; gr.addColorStop(r, `rgba(255,255,255,${Math.pow(1 - r * r, 3).toFixed(4)})`); } g.fillStyle = gr; g.fillRect(0, 0, s, s); return canvasTex(c); }
function softRectTex() { const s = 256, c = mkCanvas(s, s), g = c.getContext('2d'); g.filter = 'blur(22px)'; g.fillStyle = '#fff'; g.fillRect(48, 48, s - 96, s - 96); return canvasTex(c); }

// ═════════════════════════ EXHIBIT ARTWORK ═════════════════════════
// Overview-room signage: a lit navy enamel board with gold art-deco trim (not a framed artwork)
function drawSignBoard(ex) {
  const land = ex.id === 'welcome', w = land ? 1024 : 768, h = land ? 720 : 1024, c = mkCanvas(w, h), g = c.getContext('2d'), s = ex.sign;
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#18273d'); bg.addColorStop(1, '#0f1a2b'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.18; g.drawImage(noiseImg, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.strokeStyle = goldGrad(g, 0, h); g.lineWidth = 8; g.strokeRect(22, 22, w - 44, h - 44); g.lineWidth = 2; g.strokeRect(38, 38, w - 76, h - 76);
  // sunburst fan at the top and stepped corners
  g.save(); g.translate(w / 2, 38); g.strokeStyle = 'rgba(212,173,85,0.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 76, 0, Math.PI); g.stroke(); g.restore();
  g.fillStyle = '#d4ad55'; for (const [x, y, sx, sy] of [[38, 38, 1, 1], [w - 38, 38, -1, 1], [38, h - 38, 1, -1], [w - 38, h - 38, -1, -1]]) for (let i = 0; i < 3; i++) g.fillRect(x + sx * i * 12 - (sx < 0 ? 10 : 0), y + sy * i * 12 - (sy < 0 ? 10 : 0), 10, 10);
  let lines = s.lines;
  if (ex.team) lines = (CFG.team || []).flatMap((m) => m.role ? [m.role.toUpperCase(), m.name, ''] : [m.name]).concat(['U.S. History II · The Roaring 20s Museums']);
  g.textAlign = 'center'; g.fillStyle = goldGrad(g, 120, 200); g.font = `700 ${land ? 76 : 62}px ${SERIF}`;
  let y = land ? 190 : 200; wrapText(g, s.heading, w - 140).forEach((l) => { g.fillText(l, w / 2, y); y += 72; });
  if (s.sub) { g.fillStyle = '#e8d6a8'; g.font = `500 30px ${SANS}`; g.fillText(s.sub.split('').join(' '), w / 2, y - 14); y += 30; }
  g.strokeStyle = '#d4ad55'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 140, y - 18); g.lineTo(w / 2 + 140, y - 18); g.stroke();
  y += 42; const fs = land ? 34 : lines.length > 9 ? 30 : 33;
  for (const l of lines) {
    const head = ex.team && l && l === l.toUpperCase() && !/^U\.S/.test(l);
    g.fillStyle = head ? '#d4ad55' : '#f3e9cf'; g.font = head ? `600 ${fs - 8}px ${SANS}` : `400 ${fs}px ${SANS}`;
    if (land || ex.team) g.fillText(l, w / 2, y); else { g.textAlign = 'left'; g.fillText(l, 78, y); g.textAlign = 'center'; }
    y += l ? fs * 1.45 : fs * 0.7;
  }
  g.fillStyle = 'rgba(212,173,85,0.8)'; g.font = `500 20px ${SANS}`; g.fillText('CLICK TO READ MORE', w / 2, h - 62);
  return c;
}
function drawChart(ch) {
  const w = 1024, h = 768, c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#16202e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d4ad55'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 1; g.strokeRect(34, 34, w - 68, h - 68);
  g.fillStyle = '#f6e2a0'; g.font = `700 46px ${SERIF}`; g.textAlign = 'center'; g.fillText(ch.title, w / 2, 104);
  g.fillStyle = '#c4b590'; g.font = `400 24px ${SANS}`; g.fillText(`${ch.date} · ${ch.unit}`, w / 2, 144);
  const cols = ['#e2b75c', '#6cc2b3', '#e5866a', '#efe6d0']; const max = Math.max(...ch.series.flatMap((s) => s.values)) * 1.12;
  const x0 = 110, x1 = w - 70, y0 = 200, y1 = h - 120;
  g.strokeStyle = 'rgba(233,223,199,0.18)'; g.fillStyle = '#9a9078'; g.font = `400 20px ${SANS}`; g.textAlign = 'right';
  for (let i = 0; i <= 4; i++) { const v = max * i / 4, y = y1 - (y1 - y0) * i / 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.fillText(Math.round(v), x0 - 12, y + 6); }
  const G = ch.groups.length, S = ch.series.length, gw = (x1 - x0) / G, bw = Math.min(64, (gw * 0.78) / S);
  ch.groups.forEach((lab, gi) => { const gx = x0 + gw * gi + (gw - bw * S) / 2;
    ch.series.forEach((s, si) => { const v = s.values[gi], bh = (y1 - y0) * v / max, x = gx + si * bw; g.fillStyle = cols[si % 4]; g.fillRect(x + 3, y1 - bh, bw - 6, bh); g.fillStyle = '#efe6d0'; g.font = `500 18px ${SANS}`; g.textAlign = 'center'; g.fillText(v, x + bw / 2, y1 - bh - 8); });
    g.fillStyle = '#efe6d0'; g.font = `500 24px ${SANS}`; g.textAlign = 'center'; g.fillText(lab, x0 + gw * gi + gw / 2, y1 + 40); });
  if (S > 1) { let lx = 110; g.textAlign = 'left'; g.font = `400 21px ${SANS}`; ch.series.forEach((s, si) => { g.fillStyle = cols[si % 4]; g.fillRect(lx, h - 66, 18, 18); g.fillStyle = '#efe6d0'; g.fillText(s.name, lx + 26, h - 50); lx += g.measureText(s.name).width + 70; }); }
  return c;
}
function drawPlacard(ex) {
  const w = 768, h = 200, c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#1b1610'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d4ad55'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#d4ad55'; g.font = `500 22px ${SANS}`; g.textAlign = 'center';
  g.fillText(((ex.kind || '') + (ex.date ? '  ·  ' + ex.date : '') + (ex.centerpiece && TESTS[ex.room] ? '  ·  Room test' : '')).toUpperCase(), w / 2, 56);
  g.fillStyle = '#f6ecd2'; g.font = `700 44px ${SERIF}`; wrapText(g, ex.title, w - 60).slice(0, 2).forEach((l, i) => g.fillText(l, w / 2, 112 + i * 46));
  return c;
}
function drawSign(text) {
  const w = 1024, h = 128, c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#132033'; g.fillRect(0, 0, w, h); g.strokeStyle = goldGrad(g, 0, h); g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = goldGrad(g, 30, 100); let fs = 44; g.font = `500 ${fs}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const t = text.toUpperCase(); while (g.measureText(t).width > w - 90) { fs -= 2; g.font = `500 ${fs}px ${SANS}`; }
  g.fillText(t, w / 2, h / 2 + 3); return c;
}
const tokenBoardCanvas = mkCanvas(768, 1024); let tokenBoardTex = null;
function drawTokenBoard() {
  const w = 768, h = 1024, g = tokenBoardCanvas.getContext('2d');
  g.fillStyle = '#142030'; g.fillRect(0, 0, w, h); g.strokeStyle = goldGrad(g, 0, h); g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 2; g.strokeRect(38, 38, w - 76, h - 76);
  g.fillStyle = goldGrad(g, 70, 140); g.textAlign = 'center'; g.font = `700 64px ${SERIF}`; g.fillText('Token Board', w / 2, 130);
  g.fillStyle = '#c4b590'; g.font = `500 21px ${SANS}`; g.fillText('PRESS G FOR GAME MODE · FIVE TOKENS, ONE PER ROOM', w / 2, 178);
  TOKENS.forEach((t, i) => { const y = 250 + i * 145, cl = tokenClaims[t.id];
    g.beginPath(); g.arc(110, y + 36, 42, 0, Math.PI * 2); g.fillStyle = cl ? goldGrad(g, y - 6, y + 80) : '#2f3a4a'; g.fill();
    g.fillStyle = cl ? '#3a2a08' : '#7d8796'; g.font = `700 40px ${SERIF}`; g.fillText(String(i + 1), 110, y + 50);
    g.textAlign = 'left'; g.fillStyle = '#f6ecd2'; g.font = `700 34px ${SERIF}`; g.fillText(t.name, 180, y + 26);
    g.font = `400 26px ${SANS}`; g.fillStyle = cl ? '#f0c96a' : '#9a9078'; g.fillText(cl ? 'Collected first by ' + cl.name : 'Not yet collected', 180, y + 66); g.textAlign = 'center'; });
  g.fillStyle = '#9a9078'; g.font = `500 24px ${SERIF}`; if (!fbOn) g.fillText('Solo mode - saved on this computer', w / 2, h - 82);
  g.fillStyle = '#7d8796'; g.font = `500 20px ${SANS}`; g.fillText('RESETS EVERY DAY AT 12 AM', w / 2, h - 52);
  if (tokenBoardTex) tokenBoardTex.needsUpdate = true;
}

// ═════════════════════════ WORLD ═════════════════════════
const interactables = [], colliders = { circles: [], boxes: [] }, animated = [];
const tokenObjs = {};

async function buildWorld() {
  [woodImg, noiseImg, damaskImg, stuccoImg] = await Promise.all(['hardwood2_diffuse', 'disturb', 'floral_jacquard_diff', 'white_stucco_diff'].map((n) => imgLoad(`assets/tex/${n}.jpg`)));
  damaskImg = levels(damaskImg, 0.5, 1);
  M.stuccoN = tex('assets/tex/white_stucco_nor_gl.jpg', false); M.stuccoN.repeat.set(2, 4);
  await Promise.race([Promise.all([`700 40px ${SERIF}`, `500 40px ${SANS}`, `400 40px ${SANS}`, '40px "Special Elite"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);

  // image-based ambient light (Poly Haven "lobby" HDRI) + soft fill
  const pmrem = new THREE.PMREMGenerator(renderer);
  new EXRLoader(manager).load(LOBBY_EXR, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(t).texture; t.dispose(); pmrem.dispose(); });
  scene.add(new THREE.HemisphereLight(0xffd9a8, 0x221a14, 0.32));

  // floors
  M.marble = new THREE.MeshStandardMaterial({ map: tex('assets/tex/FloorsCheckerboard_S_Diffuse.jpg'), normalMap: tex('assets/tex/FloorsCheckerboard_S_Normal.jpg', false), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.12, envMapIntensity: 0.6, color: 0x837e76 });
  const woodMap = Object.assign(new THREE.Texture(woodImg), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: ANISO, colorSpace: THREE.SRGBColorSpace, needsUpdate: true }), // the picture already loaded for the canvas textures (not fetched twice)
    woodBump = tex('assets/tex/hardwood2_bump.jpg', false), woodRough = tex('assets/tex/hardwood2_roughness.jpg', false);
  M.wood = new THREE.MeshStandardMaterial({ map: woodMap, bumpMap: woodBump, bumpScale: 0.5, roughnessMap: woodRough, roughness: 0.8, color: 0x7a6858 });
  M.darkwood = new THREE.MeshStandardMaterial({ map: woodMap, bumpMap: woodBump, roughnessMap: woodRough, color: 0x9a6a48, roughness: 0.8 });
  M.carpet = new THREE.MeshStandardMaterial({ map: buildCarpet('#7a2424', '#d4ad55'), roughness: 1, envMapIntensity: 0.4 });
  M.stone = new THREE.MeshStandardMaterial({ map: canvasTex((() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#6a6460'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'multiply'; g.drawImage(noiseImg, 0, 0, 256, 256); return c; })()), roughness: 0.95 });
  const floorGeos = {};
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!isOpen(x, y)) continue; const rk = roomGrid[y][x]; const key = rk === 'hall' || !rk ? 'marble' : ROOMS[rk].floor;
    const g = new THREE.PlaneGeometry(T, T); g.rotateX(-Math.PI / 2); g.translate(x * T + T / 2, 0, y * T + T / 2);
    const uv = g.attributes.uv, pos = g.attributes.position, sc = key.includes('wood') ? 1 / 6 : 1 / 4;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * sc, -pos.getZ(i) * sc * (key.includes('wood') ? 2 : 1));
    (floorGeos[key] ||= []).push(g);
  }
  for (const [k, gs] of Object.entries(floorGeos)) scene.add(new THREE.Mesh(mergeGeometries(gs), M[k]));

  // ceilings
  const ceil = buildCeiling();
  M.ceiling = new THREE.MeshStandardMaterial({ map: ceil.map, normalMap: ceil.normal, roughness: 0.9, color: 0x5a5144 });
  const cg = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (isOpen(x, y)) { const g = new THREE.PlaneGeometry(T, T); g.rotateX(Math.PI / 2); g.translate(x * T + T / 2, WH, y * T + T / 2); cg.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(cg), M.ceiling));

  // walls: decorative lower band + tall upper band with clerestory windows
  const shared = buildWallShared(), lowerMats = {}, upperMats = {};
  const lowerMat = (rk) => lowerMats[rk] ||= (() => { const r = ROOMS[rk] || { wall: '#d8cbb0', accent: '#c9a24a' }; return new THREE.MeshStandardMaterial({ map: buildWallColor(r.wall, r.accent), normalMap: shared.normal, roughnessMap: shared.mr, metalnessMap: shared.mr, roughness: 1, metalness: 1, envMapIntensity: 1.1 }); })();
  const upperMat = (rk) => upperMats[rk] ||= (() => { const r = ROOMS[rk] || { wall: '#d8cbb0' }; const u = buildUpperWall(r.wall); return new THREE.MeshStandardMaterial({ map: u.map, emissiveMap: u.emissive, emissive: 0xffffff, emissiveIntensity: rk === 'nook' || rk === 'speak' ? 0.05 : 0.11, roughness: 0.92, normalMap: M.stuccoN }); })();
  const lowerGeos = {}, upperGeos = {};
  const addFace = (rk, x0, z0, x1, z1) => {
    const ang = Math.atan2(-(z1 - z0), x1 - x0);
    const g1 = new THREE.PlaneGeometry(T, LW); g1.rotateY(ang); g1.translate((x0 + x1) / 2, LW / 2, (z0 + z1) / 2); (lowerGeos[rk] ||= []).push(g1);
    const g2 = new THREE.PlaneGeometry(T, WH - LW); g2.rotateY(ang); g2.translate((x0 + x1) / 2, LW + (WH - LW) / 2, (z0 + z1) / 2); (upperGeos[rk] ||= []).push(g2);
  };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!isOpen(x, y)) continue; const rk = roomGrid[y][x] || 'hall', X0 = x * T, X1 = X0 + T, Z0 = y * T, Z1 = Z0 + T;
    if (!isOpen(x, y - 1)) addFace(rk, X0, Z0, X1, Z0);
    if (!isOpen(x, y + 1)) addFace(rk, X1, Z1, X0, Z1);
    if (!isOpen(x - 1, y)) addFace(rk, X0, Z1, X0, Z0);
    if (!isOpen(x + 1, y)) addFace(rk, X1, Z0, X1, Z1);
  }
  for (const [rk, gs] of Object.entries(lowerGeos)) scene.add(new THREE.Mesh(mergeGeometries(gs), lowerMat(rk)));
  for (const [rk, gs] of Object.entries(upperGeos)) scene.add(new THREE.Mesh(mergeGeometries(gs), upperMat(rk)));

  // shared materials
  M.gold = new THREE.MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: 0.25, emissive: 0x5a3c08, emissiveIntensity: 0.4, envMapIntensity: 1.4 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xc09848, metalness: 1, roughness: 0.35 });
  M.black = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.4 });
  M.marbleWhite = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.2, map: M.marble.map });
  M.glass = new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffe0b0, emissiveIntensity: 2.2, roughness: 0.3 });
  M.mat = new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.95, emissive: 0x2a2418 });
  M.velvet = new THREE.MeshStandardMaterial({ color: 0x4e2b2b, roughness: 0.95 });
  M.washTex = radialTex(); M.softRect = softRectTex();

  // doorways
  const lintelM = new THREE.MeshStandardMaterial({ color: 0x6a5c4a, roughness: 0.9 });
  for (const d of DOORS) for (const [x, y] of d.tiles) {
    const c = tileCenter(x, y);
    const lt = new THREE.Mesh(new THREE.BoxGeometry(T + 0.002, WH - DOOR_H, T + 0.002), lintelM); lt.position.set(c.x, DOOR_H + (WH - DOOR_H) / 2, c.z); scene.add(lt);
  }
  for (const d of DOORS) for (const [x, y, side, text] of d.signs) {
    const p = wallPose(x, y, side, -0.01), grp = new THREE.Group(); grp.position.copy(p.pos); grp.rotation.y = p.rot; scene.add(grp);
    const post = new THREE.BoxGeometry(0.18, DOOR_H, 0.18);
    const parts = [post.clone().translate(-T / 2, DOOR_H / 2, 0.06), post.clone().translate(T / 2, DOOR_H / 2, 0.06), new THREE.BoxGeometry(T + 0.18, 0.18, 0.18).translate(0, DOOR_H, 0.06), new THREE.CircleGeometry(0.7, 32, 0, Math.PI).translate(0, DOOR_H + 0.09, 0.07)];
    grp.add(new THREE.Mesh(mergeGeometries(ni(parts)), M.gold));
    const st = canvasTex(drawSign(text));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.43), new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.5 }));
    sign.position.set(0, DOOR_H + 1.15, 0.04); grp.add(sign);
  }

  for (const [rk, r] of Object.entries(ROOMS)) furnishRoom(rk, r);
  for (const ex of EXHIBITS) buildExhibit(ex);
  buildTokens();
  buildItems();
  bakeShading();
}

// ═════════════════════════ CHEAP SHADING (all baked into a few transparent meshes - no post-processing) ═════════════════════════
// A faint shaft of light under each chandelier: fades toward the floor and toward the cone's silhouette, so it reads as haze, not a lampshade
let coneMat = null;
function lightConeMat() {
  if (coneMat) return coneMat;
  coneMat = new THREE.ShaderMaterial({
    uniforms: { uSepia: SEPIA },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main() { vY = uv.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uSepia; varying float vY; varying vec3 vN; varying vec3 vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.0) * vY * vY * 0.11 * (1.0 - uSepia); gl_FragColor = vec4(vec3(1.0, 0.8, 0.52) * a, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  coneMat.userData.noSepia = true; return coneMat;
}
// Soft contact shadows under everything you can bump into, and fake ambient occlusion where every wall meets the floor
function bakeShading() {
  const dark = (map, opacity) => { const m = new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, opacity, depthWrite: false }); m.userData.noSepia = true; return m; };
  const rects = [], blobs = [];
  for (const b of colliders.boxes) rects.push(new THREE.PlaneGeometry((b.maxx - b.minx) * 1.6 + 0.3, (b.maxz - b.minz) * 1.6 + 0.3).rotateX(-Math.PI / 2).translate((b.minx + b.maxx) / 2, 0.02, (b.minz + b.maxz) / 2));
  for (const c of colliders.circles) blobs.push(new THREE.PlaneGeometry(c.r * 3.4, c.r * 3.4).rotateX(-Math.PI / 2).translate(c.x, 0.02, c.z));
  if (rects.length) scene.add(new THREE.Mesh(mergeGeometries(rects), dark(M.softRect, 0.6)));
  if (blobs.length) scene.add(new THREE.Mesh(mergeGeometries(blobs), dark(M.washTex, 0.7)));
  // occlusion strips: a gradient on the floor along each wall, and a shorter one up the wall's foot
  const gc = mkCanvas(4, 64), gg = gc.getContext('2d'), gr = gg.createLinearGradient(0, 64, 0, 0); for (let i = 0; i <= 16; i++) { const r = i / 16; gr.addColorStop(r, `rgba(255,255,255,${Math.pow(1 - r, 2.2).toFixed(4)})`); } gg.fillStyle = gr; gg.fillRect(0, 0, 4, 64);
  const grad = canvasTex(gc, false); grad.wrapS = grad.wrapT = THREE.ClampToEdgeWrapping;
  const floorPos = [], wallPos = [], floorUv = [], wallUv = [], F = 1.1, Hh = 0.7;
  const quad = (pos, uv, a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!isOpen(x, y)) continue; const X0 = x * T, X1 = X0 + T, Z0 = y * T, Z1 = Z0 + T, fy = 0.016;
    // [wall edge start, wall edge end, inward direction]
    const edges = [];
    if (!isOpen(x, y - 1)) edges.push([[X0, Z0], [X1, Z0], [0, 1]]);
    if (!isOpen(x, y + 1)) edges.push([[X1, Z1], [X0, Z1], [0, -1]]);
    if (!isOpen(x - 1, y)) edges.push([[X0, Z1], [X0, Z0], [1, 0]]);
    if (!isOpen(x + 1, y)) edges.push([[X1, Z0], [X1, Z1], [-1, 0]]);
    for (const [[ax, az], [bx, bz], [nx, nz]] of edges) {
      quad(floorPos, floorUv, [ax, fy, az], [bx, fy, bz], [bx + nx * F, fy, bz + nz * F], [ax + nx * F, fy, az + nz * F]);
      const o = 0.012; quad(wallPos, wallUv, [ax + nx * o, 0, az + nz * o], [bx + nx * o, 0, bz + nz * o], [bx + nx * o, Hh, bz + nz * o], [ax + nx * o, Hh, az + nz * o]);
    }
  }
  const strip = (pos, uv, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = dark(grad, opacity); m.side = THREE.DoubleSide; scene.add(new THREE.Mesh(g, m)); };
  strip(floorPos, floorUv, 0.55); strip(wallPos, wallUv, 0.45);
}
function chandelier(x, z, scale = 1) {
  const grp = new THREE.Group(); grp.position.set(x, WH, z); grp.scale.setScalar(scale);
  const drop = 3.6, gold = [], glass = [];
  gold.push(new THREE.CylinderGeometry(0.03, 0.03, drop, 8).translate(0, -drop / 2, 0), new THREE.CylinderGeometry(0.22, 0.1, 0.12, 20).translate(0, -0.06, 0));
  for (const [r, h, y] of [[0.75, 0.26, -drop - 0.2], [0.55, 0.24, -drop - 0.47], [0.35, 0.22, -drop - 0.72]]) {
    glass.push(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h, 28, 1, true).translate(0, y, 0));
    gold.push(new THREE.TorusGeometry(r, 0.03, 6, 40).rotateX(Math.PI / 2).translate(0, y + h / 2, 0), new THREE.TorusGeometry(r, 0.03, 6, 40).rotateX(Math.PI / 2).translate(0, y - h / 2, 0));
  }
  gold.push(new THREE.ConeGeometry(0.12, 0.3, 16).rotateX(Math.PI).translate(0, -drop - 1.0, 0));
  grp.add(new THREE.Mesh(mergeGeometries(ni(gold)), M.gold), new THREE.Mesh(mergeGeometries(ni(glass)), M.glass));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.washTex, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(4.5, 4.5, 1); halo.position.y = -drop - 0.45; grp.add(halo);
  const coneH = WH / scale - drop - 1.0, cone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 4.6, coneH, 40, 1, true), lightConeMat()); cone.position.y = -drop - 1.0 - coneH / 2; grp.add(cone);
  scene.add(grp);
}
function column(x, z) {
  const gold = [new THREE.CylinderGeometry(0.7, 0.45, 0.6, 20).translate(0, WH - 0.3, 0)];
  for (let i = 0; i < 3; i++) gold.push(new THREE.TorusGeometry(0.44, 0.035, 6, 28).rotateX(Math.PI / 2).translate(0, 0.5 + i * 0.13, 0));
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 1.2).translate(0, 0.175, 0), M.black));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, WH - 0.95, 20).translate(0, 0.35 + (WH - 0.95) / 2, 0), M.marbleWhite));
  g.add(new THREE.Mesh(mergeGeometries(ni(gold)), M.gold));
  scene.add(g); colliders.circles.push({ x, z, r: 0.6 });
}
function bench(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.22, 0.8, 2, 0.08).translate(0, 0.5, 0), M.velvet));
  g.add(new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.12, 0.4, 0.7).translate(-1.05, 0.2, 0), new THREE.BoxGeometry(0.12, 0.4, 0.7).translate(1.05, 0.2, 0)]), M.gold));
  scene.add(g); colliders.boxes.push({ minx: x - 1.3, maxx: x + 1.3, minz: z - 0.5, maxz: z + 0.5 });
}
function pedestalWith(x, z, buildTop) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z);
  grp.add(new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.0, 1.2, 2, 0.05).translate(0, 0.5, 0), M.black));
  grp.add(new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 1.24).translate(0, 0.97, 0), M.gold));
  const top = new THREE.Group(); top.position.y = 1.0; grp.add(top); buildTop(top);
  scene.add(grp); colliders.boxes.push({ minx: x - 0.7, maxx: x + 0.7, minz: z - 0.7, maxz: z + 0.7 }); return grp;
}
function runner(r) {
  const [cx, cz] = roomCenter(r), len = (r.x1 - r.x0 + 1) * T - 1.5 * T;
  const t = buildRunner('#3e2624', r.accent); t.repeat.set(1, len / 4);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, len), new THREE.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.3 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(cx, 0.012, cz); scene.add(m);
}
function sconces(r) {
  const gold = [], glass = [], washM = new THREE.MeshBasicMaterial({ map: M.washTex, color: 0xffb46a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const spots = [];
  for (const dx of [3, 6]) { spots.push([(r.x0 + dx) * T, r.y0 * T, 0, r.y0 - 1], [(r.x0 + dx) * T, (r.y1 + 1) * T, Math.PI, r.y1 + 1]); }
  for (const [x, z, rot, ty] of spots) {
    const tx = x / T; if (isOpen(tx - 1, ty) || isOpen(tx, ty)) continue; // not over a doorway
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z), put = (geo) => geo.applyMatrix4(m);
    gold.push(put(new THREE.BoxGeometry(0.24, 0.62, 0.05).translate(0, 3.65, 0.025)), put(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6).rotateX(Math.PI / 2).translate(0, 3.5, 0.24)), put(new THREE.CylinderGeometry(0.05, 0.08, 0.1, 12).translate(0, 3.55, 0.45)), put(new THREE.TorusGeometry(0.2, 0.02, 6, 24).rotateX(Math.PI / 2).translate(0, 3.6, 0.45)));
    glass.push(put(new THREE.CylinderGeometry(0.2, 0.1, 0.4, 18, 1, true).translate(0, 3.8, 0.45)));
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.6), washM); wash.position.set(0, 3.8, 0.04).applyMatrix4(m); wash.rotation.y = rot; scene.add(wash);
  }
  if (gold.length) scene.add(new THREE.Mesh(mergeGeometries(ni(gold)), M.gold), new THREE.Mesh(mergeGeometries(ni(glass)), M.glass));
}
function addLight(x, z, color, intensity, dist, y = WH - 4, decay = 1.4) { const l = new THREE.PointLight(color, intensity, dist, decay); l.position.set(x, y, z); scene.add(l); return l; }

// ═════════════════════════ SPEAKEASY DANCERS ═════════════════════════
// Giant shadows of the crowd, thrown up the walls by the candlelight: one canvas sprite sheet (8 frames × 5 scenes)
// on a few flat planes, flickering with the room light. No real shadows.
const DANCE_ROWS = 5;
function danceSheet() {
  const F = 8, CW = 288, CH = 320, c = mkCanvas(CW * F, CH * DANCE_ROWS), g = c.getContext('2d');
  const line = (pts, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
  const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  // two-bone limb from a toward target b; bend (±1) picks which side the elbow / knee pops out
  const ik = (a, b, l1, l2, bend) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1e-3, Math.hypot(dx, dy)), D = Math.min(d, l1 + l2 - 1e-3);
    const t = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))), e = Math.atan2(dy, dx) + bend * t;
    return [[a[0] + Math.cos(e) * l1, a[1] + Math.sin(e) * l1], [a[0] + dx / d * D, a[1] + dy / d * D]];
  };
  const prop = (kind, hd, el, s) => {
    const d = Math.hypot(hd[0] - el[0], hd[1] - el[1]), u = [(hd[0] - el[0]) / d, (hd[1] - el[1]) / d];
    if (kind === 'glass') { g.beginPath(); g.moveTo(hd[0] - 9 * s, hd[1] - 16 * s); g.lineTo(hd[0] + 9 * s, hd[1] - 16 * s); g.lineTo(hd[0], hd[1] - 5 * s); g.fill(); line([[hd[0], hd[1] - 5 * s], [hd[0], hd[1] + 2 * s]], 2 * s); }
    if (kind === 'bottle') { line([hd, [hd[0] + u[0] * 22 * s, hd[1] + u[1] * 22 * s]], 10 * s); line([hd, [hd[0] + u[0] * 34 * s, hd[1] + u[1] * 34 * s]], 4 * s); }
    if (kind === 'holder') { const e = [hd[0] + 38 * s, hd[1] - 14 * s]; line([hd, e], 2.5 * s); disc(e[0], e[1], 2.5 * s); }
  };
  // One person standing on (x, y), scale s. o: lean (-1..1 toward the right), bob, tilt (head),
  // fL/fR = feet relative to (x, y); hL/hR = hands relative to the shoulders, or HL/HR in absolute pixels;
  // kL/kR, eL/eR = which way knees / elbows bend (or eL/eR as a fixed elbow point relative to the shoulders);
  // lady (dress + bob + feather) or not (jacket + fedora); pL/pR = 'glass' | 'bottle' | 'holder' in that hand
  const person = (x, y, s, o) => {
    const lean = o.lean || 0, bob = o.bob || 0, P = (v) => [x + v[0] * s, y + v[1] * s];
    const hip = P([lean * 10, -95 - bob]), sh = P([lean * 24, -150 - bob]), head = [sh[0] + (lean * 6 + (o.tilt || 0) * 8) * s, sh[1] - 24 * s];
    for (const [side, f, kb] of [[-1, o.fL || [-14, 0], o.kL ?? 1], [1, o.fR || [14, 0], o.kR ?? -1]]) {
      const h = [hip[0] + side * 7 * s, hip[1]], [k, ft] = ik(h, P(f), 48 * s, 48 * s, kb); line([h, k, ft], (o.lady ? 11 : 15) * s);
    }
    if (o.lady) {
      // drop-waist dress that swishes
      const sw = (o.swish || 0) * 10 * s; g.beginPath(); g.moveTo(sh[0] - 15 * s, sh[1]); g.lineTo(sh[0] + 15 * s, sh[1]);
      g.lineTo(x + 31 * s + sw, y - (58 + bob) * s); g.lineTo(x - 31 * s + sw, y - (58 + bob) * s); g.closePath(); g.fill();
    } else { line([hip, sh], 30 * s); g.fillRect(sh[0] - 18 * s, sh[1] - 2 * s, 36 * s, 60 * s); }
    for (const [side, hnd, H, eb, pr] of [[-1, o.hL || [-20, 60], o.HL, o.eL ?? 1, o.pL], [1, o.hR || [20, 60], o.HR, o.eR ?? -1, o.pR]]) {
      const a = [sh[0] + side * 13 * s, sh[1] + 3 * s], tgt = H || [sh[0] + hnd[0] * s, sh[1] + hnd[1] * s];
      let el, hd;
      if (Array.isArray(eb)) { el = [sh[0] + eb[0] * s, sh[1] + eb[1] * s]; hd = tgt; } else [el, hd] = ik(a, tgt, 34 * s, 31 * s, eb);
      line([a, el, hd], 9 * s); if (pr) prop(pr, hd, el, s);
    }
    disc(head[0], head[1], 13 * s);
    if (o.lady) {
      g.beginPath(); g.ellipse(head[0], head[1] + 2 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2); g.fill();
      line([[head[0] + 6 * s, head[1] - 10 * s], [head[0] + 15 * s, head[1] - 36 * s]], 3 * s);
    } else {
      g.beginPath(); g.ellipse(head[0], head[1] - 9 * s, 22 * s, 4 * s, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(head[0] - 12 * s, head[1] - 26 * s, 24 * s, 17 * s);
    }
  };
  const charleston = (p, lady) => {
    const a = p * Math.PI * 2, sw = Math.sin(a), cs = Math.cos(a), kl = Math.max(0, sw), kr = Math.max(0, -sw);
    return { lady, bob: Math.abs(sw) * 7, lean: sw * 0.12, swish: sw, kL: -1, kR: 1, fL: [-14 - kl * 40, -kl * 32], fR: [14 + kr * 40, -kr * 32], hL: [-34 - sw * 12, 34 - cs * 30], hR: [34 - sw * 12, 34 + cs * 30] };
  };
  // scenes: 0 a Charleston pair · 1 a swing couple holding hands · 2 a slow-dancing couple · 3 drinkers (a man with a glass, a flapper with a cigarette holder) · 4 a flapper dancing with her arms up and a man toasting with a bottle
  const scenes = [
    (p, y, s) => { person(CW * 0.29, y, s, charleston(p, true)); person(CW * 0.71, y, s, charleston(p + 0.5, false)); },
    (p, y, s) => {
      const a = p * Math.PI * 2, sw = Math.sin(a), cs = Math.cos(a), M = [CW / 2, y - (128 + cs * 8) * s], step = (k) => [[-16 + k * 14, -Math.max(0, k) * 12], [16 - k * 14, -Math.max(0, -k) * 12]];
      const [aL, aR] = step(sw), [bL, bR] = step(-sw);
      person(CW * 0.34 + sw * 8 * s, y, s, { lady: true, lean: 0.25, swish: -sw, bob: Math.abs(cs) * 4, fL: aL, fR: aR, HR: M, hL: [-36, -46 + cs * 18], eL: -1 });
      person(CW * 0.66 - sw * 8 * s, y, s, { lean: -0.25, bob: Math.abs(cs) * 4, fL: bL, fR: bR, HL: M, hR: [30, 46 - sw * 10] });
    },
    (p, y, s) => {
      const a = p * Math.PI * 2, sw = Math.sin(a), sway = sw * 12 * s, ax = CW / 2 - 24 * s + sway, bx = CW / 2 + 24 * s + sway;
      person(ax, y, s, { lady: true, lean: 0.4, swish: sw, fL: [-14 + sw * 6, 0], fR: [12 + sw * 6, -Math.max(0, sw) * 8], HR: [bx - 2 * s, y - 152 * s], hL: [-40, -30], eL: -1 });
      person(bx, y, s, { lean: -0.4, fL: [-12 + sw * 6, -Math.max(0, -sw) * 8], fR: [14 + sw * 6, 0], HL: [ax + 4 * s, y - 112 * s], hR: [22, 58] });
    },
    (p, y, s) => {
      const a = p * Math.PI * 2, lift = (1 - Math.cos(a)) / 2, puff = (1 - Math.cos(a + 2.2)) / 2, mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      person(CW * 0.3, y, s, { lean: Math.sin(a) * 0.08, tilt: lift * 0.5, fL: [-16, 0], fR: [16, 0], hL: [-16, 58], hR: mix([26, 50], [4, -20], lift), eR: mix([30, 26], [36, 4], lift), pR: 'glass' });
      person(CW * 0.69, y, s, { lady: true, lean: Math.sin(a + 1) * 0.12, swish: Math.sin(a + 1), fL: [-10, 0], fR: [14, -4], hL: [-26, 40], pL: 'glass', hR: mix([30, 24], [8, -16], puff), eR: mix([30, 14], [32, 2], puff), pR: 'holder' });
    },
    (p, y, s) => {
      const a = p * Math.PI * 2, sw = Math.sin(a), cs = Math.cos(a), f = charleston(p, true);
      person(CW * 0.3, y, s, { ...f, hL: [-26, -74 + cs * 12], hR: [26, -74 - cs * 12], eL: -1, eR: 1 });
      person(CW * 0.71, y, s, { lean: -sw * 0.1, bob: Math.abs(sw) * 4, fL: [-16, -Math.max(0, sw) * 16], fR: [16, -Math.max(0, -sw) * 16], hR: [34, -32 + sw * 8], eR: 1, pR: 'bottle', hL: [-24, 40], eL: [-34, 20] });
    },
  ];
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  for (let row = 0; row < DANCE_ROWS; row++) for (let f = 0; f < F; f++) {
    g.save(); g.translate(f * CW, row * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); g.filter = 'blur(3px)';
    scenes[row](f / F, CH - 6, 1.38); g.restore();
  }
  return c;
}
function danceShadows(flicker) {
  const sheet = canvasTex(danceSheet(), false), H = 9.6, W = H * 288 / 320, dancers = [];
  // the candlelight pooled on the wall behind the crowd, so the shadows have something to darken
  const glowM = new THREE.MeshBasicMaterial({ map: M.washTex, color: 0xffa860, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // [wall centre x (m), wall, scene, frames per second, drift]: one scene each side of the doorway on the north wall,
  // three overlapping along the back wall behind the bar (the side walls hold the framed pictures)
  const nz = ROOMS.speak.y0 * T, sz = (ROOMS.speak.y1 + 1) * T;
  for (const [cx, side, row, fps, drift] of [[175.5, 'N', 0, 8, 0.12], [187.5, 'N', 1, 6, 0.12], [175.7, 'S', 3, 4, 0.3], [181.5, 'S', 2, 4, 0.3], [187.3, 'S', 4, 7, 0.3]]) {
    const tex = sheet.clone(); tex.repeat.set(1 / 8, 1 / DANCE_ROWS); tex.offset.y = (DANCE_ROWS - 1 - row) / DANCE_ROWS; tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), mat), grp = new THREE.Group();
    grp.position.set(cx, 0, side === 'N' ? nz + 0.05 + dancers.length * 0.004 : sz - 0.05 - dancers.length * 0.004); grp.rotation.y = side === 'N' ? 0 : Math.PI;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.25, H * 1.15).translate(0, H * 0.45, -0.02), glowM); glow.renderOrder = 1; mesh.renderOrder = 2;
    grp.add(glow, mesh); scene.add(grp); dancers.push({ tex, mat, mesh, fps, drift, seed: dancers.length * 0.41 + row * 0.23 });
  }
  animated.push((t) => {
    const k = flicker.intensity / 58;
    for (const d of dancers) {
      d.tex.offset.x = Math.floor(t * d.fps + d.seed * 8) % 8 / 8;
      d.mesh.position.x = Math.sin(t * 0.3 + d.seed * 9) * d.drift; // drifting a little as they move
      d.mesh.scale.setScalar(1 + 0.04 * Math.sin(t * 0.6 + d.seed * 5)); // nearer / farther from the candles
      d.mat.opacity = 0.62 * k;
    }
    glowM.opacity = 0.5 * k;
  });
  speakeasyMotion(flicker, sheet);
}
// Speakeasy light show: a turning mirror ball throwing spots over every wall and the floor, colored spotlight pools roaming
// the dance floor, and crowd shadows sliding along both side walls.
// All flat additive / transparent quads moved on the CPU; only updated while you're in (or next to) the Speakeasy.
function speakeasyMotion(flicker, sheet) {
  const r = ROOMS.speak, X0 = r.x0 * T, X1 = (r.x1 + 1) * T, Z0 = r.y0 * T, Z1 = (r.y1 + 1) * T, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2 - 1, BY = 7.4;
  const DOOR_X0 = 60 * T - 0.2, DOOR_X1 = 61 * T + 0.2, near = () => player.room === 'speak' || player.room === 'w5';
  // ── the mirror ball, on a chain from the ceiling
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 1, roughness: 0.18, flatShading: true, emissive: 0x6a5a40, emissiveIntensity: 0.6 }));
  ball.position.set(cx, BY, cz); scene.add(ball);
  scene.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, WH - BY - 0.4, 5).translate(cx, BY + 0.4 + (WH - BY - 0.4) / 2, cz), M.black));
  // ── mirror-ball spots: rays from the ball, landed on whichever wall / floor they hit first
  const N = 72, dirs = [], dotM = new THREE.MeshBasicMaterial({ map: M.washTex, color: 0xfff0d8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < N; i++) { const y = -0.95 + 1.15 * (i + 0.5) / N, rr = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
  const dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dotM, N); dots.frustumCulled = false; dots.userData.room = 'speak'; scene.add(dots);
  const tints = [0xfff2dc, 0xffc890, 0xffa0a0, 0xc8e0ff, 0xffe0a0]; for (let i = 0; i < N; i++) dots.setColorAt(i, new THREE.Color(tints[i % tints.length]));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const faces = [[new THREE.Vector3(1, 0, 0), X0 + 0.04], [new THREE.Vector3(-1, 0, 0), -(X1 - 0.04)], [new THREE.Vector3(0, 0, 1), Z0 + 0.04], [new THREE.Vector3(0, 0, -1), -(Z1 - 0.04)], [new THREE.Vector3(0, 1, 0), 0.03]];
  const o = new THREE.Vector3(cx, BY, cz), zAxis = new THREE.Vector3(0, 0, 1);
  // ── colored spotlight pools roaming the dance floor
  const pools = [0xffa050, 0xff6a70, 0xffd070].map((c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: M.washTex, color: c, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.y = 0.04 + i * 0.003; scene.add(m); return m;
  });
  const rowTex = (row) => { const t = sheet.clone(); t.repeat.set(1 / 8, 1 / DANCE_ROWS); t.offset.y = (DANCE_ROWS - 1 - row) / DANCE_ROWS; t.needsUpdate = true; return t; };
  const shadowMat = (row) => new THREE.MeshBasicMaterial({ map: rowTex(row), color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
  // ── crowd shadows sliding along the side walls (over the framed pictures, like a real passing crowd)
  const SW = 4.9, SH = 6.6, wallSh = [];
  for (const [side, row, speed] of [['W', 3, 0.9], ['W', 0, 0.9], ['E', 1, -0.8], ['E', 4, -0.8]]) {
    const mat = shadowMat(row), mesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).translate(0, SH / 2, 0), mat), grp = new THREE.Group();
    grp.position.set(side === 'W' ? X0 + 0.18 : X1 - 0.18, 0, 0); grp.rotation.y = side === 'W' ? Math.PI / 2 : -Math.PI / 2; grp.add(mesh); scene.add(grp);
    mesh.renderOrder = 3; wallSh.push({ grp, mat, speed, fps: 6, seed: wallSh.length * 0.5, phase: (wallSh.length % 2) * 0.5 });
  }
  const span = Z1 - Z0 + SW;
  animated.push((t) => {
    if (!near()) return;
    const k = flicker.intensity / 58, spin = t * 0.35;
    ball.rotation.y = spin;
    // mirror-ball spots
    for (let i = 0; i < N; i++) {
      d.copy(dirs[i]).applyAxisAngle(up, spin); let best = Infinity, n = null;
      for (const [fn, c] of faces) { const den = fn.dot(d); if (den >= -1e-4) continue; const tt = -(fn.dot(o) - c) / den; if (tt > 0 && tt < best) { best = tt; n = fn; } }
      pos.copy(o).addScaledVector(d, best);
      if (!n || (n === faces[2][0] && pos.x > DOOR_X0 && pos.x < DOOR_X1)) { dots.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; } // none in the open doorway
      q.setFromUnitVectors(zAxis, n); const s = 0.4 + best * 0.05; scl.set(s, s, 1);
      dots.setMatrixAt(i, m4.compose(pos, q, scl));
    }
    dots.instanceMatrix.needsUpdate = true; dotM.opacity = 0.85 * k;
    // spotlight pools
    pools.forEach((p, i) => { p.position.x = cx + Math.sin(t * (0.31 + i * 0.07) + i * 2) * (X1 - X0) * 0.32; p.position.z = cz + 0.5 + Math.sin(t * (0.43 + i * 0.05) + i) * (Z1 - Z0) * 0.22; p.material.opacity = 0.38 * k; });
    // side-wall shadows slide past and wrap around
    for (const w of wallSh) {
      const u = ((t * Math.abs(w.speed) / span + w.phase) % 1) * span - SW / 2;
      w.grp.position.z = w.speed > 0 ? Z0 + u : Z1 - u;
      w.mat.map.offset.x = Math.floor(t * w.fps + w.seed * 8) % 8 / 8; w.mat.opacity = 0.5 * k;
    }
  });
}

// Big Al's Warehouse (the boss fight's sealed room): hanging work lamps, crates and barrels in the corners, a painted sign
function arenaRoom(r, cx, cz) {
  const a = { x0: r.x0 * T, x1: (r.x1 + 1) * T, z0: r.y0 * T, z1: (r.y1 + 1) * T };
  for (const dx of [-9, 0, 9]) {
    addLight(cx + dx, cz, 0xffb766, dx ? 210 : 260, 30, 7.2, 2);
    scene.add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, WH - 7.6, 5).translate(cx + dx, 7.6 + (WH - 7.6) / 2, cz), M.black));
    scene.add(new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.4, 24, 1, true).translate(cx + dx, 7.45, cz), new THREE.MeshStandardMaterial({ color: 0x2e3a30, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide })));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), M.glass); bulb.position.set(cx + dx, 7.25, cz); scene.add(bulb);
  }
  const crate = new THREE.MeshStandardMaterial({ color: 0x6a523a, roughness: 0.8 }), barrel = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.7 });
  const crates = [], barrels = [];
  for (const [x, z] of [[a.x0 + 0.9, a.z0 + 0.9], [a.x1 - 0.9, a.z0 + 0.9], [a.x0 + 0.9, a.z1 - 0.9], [a.x1 - 0.9, a.z1 - 0.9]]) {
    crates.push(box(1.2, 1.2, 1.2, x, 0.6, z), box(1.1, 1.0, 1.1, x + 0.05, 1.7, z - 0.05)); colliders.boxes.push({ minx: x - 0.7, maxx: x + 0.7, minz: z - 0.7, maxz: z + 0.7 });
  }
  for (const [x, z] of [[a.x0 + 7, a.z0 + 0.7], [a.x0 + 8.3, a.z0 + 0.7], [a.x1 - 7, a.z1 - 0.7], [a.x1 - 8.3, a.z1 - 0.7]]) { barrels.push(cylY(0.5, 1.1, x, 0.55, z, 16)); colliders.circles.push({ x, z, r: 0.55 }); }
  scene.add(meshOf(crates, crate), meshOf(barrels, barrel));
  const sign = textPlane(9, 1.4, (c, w, h) => { c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d4ad55'; c.lineWidth = h * 0.06; c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16); c.fillStyle = '#f0d590'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.5}px ${SERIF}`; c.fillText("BIG AL'S WAREHOUSE", w / 2, h * 0.55); }, 1024, 0.5);
  sign.position.set(cx, 6.2, a.z0 + 0.05); scene.add(sign);
}
// ── the Vault (Game mode's ending): a round bank-vault door in a steel housing, in the middle of the Overview's west wall
// (the back of the museum), with a light for each of the 5 tokens. Finding the 5th sets off a rumble and a short cutscene
// (`vaultUnlock`): Game mode turns off and the door swings open on a gold glow. Click the glow to step inside: a fade
// takes you to the Vault (`vault` in ROOMS: a sealed room of its own, no doorways, never on the map), heaped with gold
// coins (just for show) round the Golden Fedora on a pedestal; the same door on its east wall takes you back. It's solo:
// inside, nobody else is drawn and you're off everyone's map. Your bean wears the gold hat from then on (switchable on
// the join card). Open for good, and only for you (rs_vault): everyone else still sees their own Vault shut until they crack it.
let vaultOpen = false, vaultSeen = false, vault = null, cine = null;
try { vaultOpen = localStorage.getItem('rs_vault') === 'open'; vaultSeen = localStorage.getItem('rs_vault_seen') === '1'; } catch (e) { }
const VAULT_AT = { x: ROOMS.lobby.x0 * T, z: (ROOMS.lobby.y0 + ROOMS.lobby.y1 + 1) / 2 * T }; // the middle of the Overview's west wall
const VROOM = (() => { const r = ROOMS.vault; return { x0: r.x0 * T, x1: (r.x1 + 1) * T, z0: r.y0 * T, z1: (r.y1 + 1) * T, cz: (r.y0 + r.y1 + 1) / 2 * T }; })();
const inVault = () => roomGrid[Math.floor(player.z / T)]?.[Math.floor(player.x / T)] === 'vault';
const vaultFronts = [];
// a round vault door in a steel housing against a wall (local +z faces the room); `open` swings it out on a gold glow
function vaultFront(x, z, rot, { title, sub, lamps: nl, key }) {
  cpMats();
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  const steel = new THREE.MeshStandardMaterial({ color: 0x464c54, metalness: 0.85, roughness: 0.32 }), steel2 = new THREE.MeshStandardMaterial({ color: 0x5e656e, metalness: 0.9, roughness: 0.25 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 0.9 });
  g.add(meshOf([box(3.5, 4.3, 0.7, 0, 2.15, 0.35)], steel), meshOf([box(3.62, 0.08, 0.78, 0, 4.3, 0.37), box(3.62, 0.08, 0.78, 0, 0.04, 0.37), box(0.08, 4.3, 0.78, -1.79, 2.15, 0.37), box(0.08, 4.3, 0.78, 1.79, 2.15, 0.37), new THREE.TorusGeometry(1.42, 0.07, 10, 56).translate(0, 2.1, 0.71)], M.gold));
  // the recess behind the door: dark while it's shut, a glowing gold doorway once it's open
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.36, 48), dark); back.position.set(0, 2.1, 0.705); g.add(back);
  const add = (geo, op, map) => { const m = new THREE.MeshBasicMaterial({ map, color: 0xffc860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.userData.noSepia = true; const o = new THREE.Mesh(geo, m); o.userData.op = op; g.add(o); return o; };
  const glows = [add(new THREE.CircleGeometry(1.36, 48).translate(0, 2.1, 0.712), 0.45), add(new THREE.CircleGeometry(1.36, 48).translate(0, 2.1, 0.714), 1, M.washTex), add(new THREE.PlaneGeometry(7, 7).translate(0, 2.1, 0.8), 0.5, M.washTex)];
  const door = new THREE.Group(); door.position.set(-1.38, 0, 0.72); g.add(door);
  const bolts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; bolts.push(cylZ(0.07, 0.08, 1.38 + Math.cos(a) * 1.15, 2.1 + Math.sin(a) * 1.15, 0.32, 12)); }
  const spokes = []; for (let i = 0; i < 3; i++) spokes.push(box(1.7, 0.08, 0.08).rotateZ(i * Math.PI / 3).translate(1.38, 2.1, 0.48));
  door.add(meshOf([cylZ(1.38, 0.3, 1.38, 2.1, 0.15, 56)], steel2),
    meshOf([new THREE.TorusGeometry(1.38, 0.06, 10, 56).translate(1.38, 2.1, 0.3), ...bolts, cylZ(0.3, 0.14, 1.38, 2.1, 0.36, 32), new THREE.TorusGeometry(0.8, 0.05, 10, 48).translate(1.38, 2.1, 0.48), ...spokes, box(0.14, 0.55, 0.2, 0.05, 3.0, 0.15), box(0.14, 0.55, 0.2, 0.05, 1.2, 0.15)], M.brass),
    meshOf([cylZ(0.12, 0.16, 1.38, 2.1, 0.5, 20)], dark));
  const lamps = []; for (let i = 0; i < nl; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3020, metalness: 0.6, roughness: 0.4 })); l.material.userData.noSepia = true; l.position.set((i - (nl - 1) / 2) * 0.34, 3.88, 0.72); g.add(l); lamps.push(l); }
  const plate = textPlane(3.4, 0.9, (c, w, h) => { c.fillStyle = '#16181a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d4ad55'; c.lineWidth = h * 0.05; c.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); c.fillStyle = '#f0d590'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.42}px ${SERIF}`; c.fillText(title, w / 2, h * 0.4); c.font = `500 ${h * 0.15}px ${SANS}`; c.fillStyle = '#e8dcc4'; c.fillText(sub, w / 2, h * 0.76); }, 768, 0.6);
  plate.position.set(0, 4.95, 0.06); g.add(plate);
  const glow = makeGlow(0.45); addHulls(g, glow);
  g.traverse((o) => { if (o.isMesh && !o.userData.noHull && o.material.blending !== THREE.AdditiveBlending && o !== plate) { o.userData[key] = true; o.userData.glow = glow; interactables.push(o); } });
  door.traverse((o) => { o.userData.dynamic = true; }); glows.forEach((o) => { o.userData.dynamic = true; }); // these move later: never baked into the room's merged meshes
  // where the open door ends up (it swings out into the room, toward local +z): it blocks the way like any other furniture
  const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z), c1 = new THREE.Vector3(-1.5, 0, 0.6).applyMatrix4(m), c2 = new THREE.Vector3(-2.4, 0, 3.4).applyMatrix4(m);
  const f = { g, door, lamps, glows, open: 0, dur: 1.4, swung: { minx: Math.min(c1.x, c2.x), maxx: Math.max(c1.x, c2.x), minz: Math.min(c1.z, c2.z), maxz: Math.max(c1.z, c2.z) } };
  const h1 = new THREE.Vector3(-1.8, 0, 0).applyMatrix4(m), h2 = new THREE.Vector3(1.8, 0, 0.75).applyMatrix4(m); colliders.boxes.push({ minx: Math.min(h1.x, h2.x), maxx: Math.max(h1.x, h2.x), minz: Math.min(h1.z, h2.z), maxz: Math.max(h1.z, h2.z) });
  vaultFronts.push(f); return f;
}
function swingOpen(f, instant) {
  if (f.open > 0) return; colliders.boxes.push(f.swung);
  if (instant) { f.open = 1; f.door.rotation.y = -1.9; f.glows.forEach((o) => (o.material.opacity = o.userData.op)); } else { f.dur = 2.2; f.open = 0.001; }
}
animated.push((t, dt) => {
  for (const f of vaultFronts) {
    if (f.open > 0 && f.open < 1) { f.open = Math.min(1, f.open + (dt || 0) / f.dur); const e = f.open < 0.5 ? 4 * f.open ** 3 : 1 - (-2 * f.open + 2) ** 3 / 2; f.door.rotation.y = -1.9 * e; f.glows.forEach((o) => (o.material.opacity = o.userData.op * e)); }
    else if (f.open >= 1) f.glows[2].material.opacity = 0.42 + Math.sin(t * 2.2) * 0.1; // the glow breathes
  }
});
function buildVault() {
  vault = vaultFront(VAULT_AT.x, VAULT_AT.z, Math.PI / 2, { title: 'THE VAULT', sub: 'FIND ALL 5 GAME MODE TOKENS (G) TO OPEN IT', lamps: TOKENS.length, key: 'vault' });
  if (vaultOpen) swingOpen(vault, true);
}
// coins piled every which way, as a tiling texture: the deep layers of every heap, under the real coins on top
function coinTex() {
  const n = 256, c = mkCanvas(n, n), g = c.getContext('2d'); g.fillStyle = '#4a300a'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const r = 7 + Math.random() * 6, x = Math.random() * n, y = Math.random() * n, sq = 0.4 + Math.random() * 0.6, a = Math.random() * Math.PI;
    for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.scale(1, sq);
      const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); gr.addColorStop(0, '#ffe9a0'); gr.addColorStop(0.6, '#c8902c'); gr.addColorStop(1, '#7a5010');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#4a300a'; g.lineWidth = 1.2; g.stroke(); g.restore(); }
  }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// one gold coin's face (a rim, a raised ring and a bright highlight), drawn once
function coinFace() {
  const n = 64, c = mkCanvas(n, n), g = c.getContext('2d'), gr = g.createRadialGradient(n * 0.38, n * 0.36, 2, n / 2, n / 2, n / 2);
  gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#e8b850'); gr.addColorStop(1, '#a8741e'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  g.strokeStyle = '#7a5214'; g.lineWidth = 4; g.beginPath(); g.arc(n / 2, n / 2, n / 2 - 2, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,244,200,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(n / 2, n / 2, n * 0.33, 0, Math.PI * 2); g.stroke();
  return canvasTex(c);
}
// the Vault: heaps of gold coins along the walls and in the corners (thousands of real coins, one instanced draw), coin towers, two chests spilling over, a chandelier,
// and the Golden Fedora on a pedestal inside velvet ropes, under a beam of light; the way out on the east wall
function vaultRoom(r, cx, cz) {
  const a = VROOM, R = (n) => (Math.random() - 0.5) * n;
  chandelier(cx, cz, 1.0); addLight(cx, cz, 0xffc979, 430, 30, 6.2, 2);
  // every coin in the room is one instance of the same little coin: heaps, spills, the floor, the chests
  const mats = [], dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), qn = new THREE.Quaternion(), qt = new THREE.Quaternion(), eu = new THREE.Euler();
  const put1 = (x, y, z, n, tilt) => { qn.setFromUnitVectors(up, n); qt.setFromEuler(eu.set(R(tilt), Math.random() * 6.3, R(tilt))); dummy.quaternion.copy(qn).multiply(qt); dummy.position.set(x - cx, y, z - cz); dummy.updateMatrix(); mats.push(dummy.matrix.clone()); };
  const cores = [];
  // a heap: a rounded mound (a dark-gold core so no gaps show) with coins lying all over its surface, tilted every which way, and a few spilled round its foot
  const dome = (x, z, rad, h, y0 = 0, spill = true) => {
    const f = (d) => h * Math.pow(Math.cos(Math.min(1, d / rad) * Math.PI / 2), 1.3), pts = [];
    for (let i = 12; i >= 0; i--) { const d = rad * i / 12; pts.push(new THREE.Vector2(d * 0.97, Math.max(0, f(d) * 0.96 - 0.02))); }
    const lg = new THREE.LatheGeometry(pts, 28).translate(x, y0, z), uv = lg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rad * 3.2, uv.getY(i) * (rad + h) * 1.1); cores.push(lg);
    const n = Math.round(Math.PI * rad * rad * 40);
    for (let i = 0; i < n; i++) { const d = rad * Math.sqrt(Math.random()), th = Math.random() * Math.PI * 2, sl = (f(d + 0.02) - f(Math.max(0, d - 0.02))) / 0.04;
      put1(x + Math.cos(th) * d, y0 + f(d) + 0.006, z + Math.sin(th) * d, new THREE.Vector3(-sl * Math.cos(th), 1, -sl * Math.sin(th)).normalize(), 1.0); }
    if (spill) for (let i = 0; i < rad * 16; i++) { const th = Math.random() * Math.PI * 2, d = rad * (0.98 + Math.random() * 0.5); put1(x + Math.cos(th) * d, 0.012, z + Math.sin(th) * d, up, 0.25); }
  };
  const heap = (x, z, rad, h) => { // a main mound with two smaller ones slumped against it, so no two heaps look alike
    dome(x, z, rad, h); for (let k = 0; k < 2; k++) { const th = Math.random() * Math.PI * 2; dome(x + Math.cos(th) * rad * 0.5, z + Math.sin(th) * rad * 0.5, rad * 0.55, h * (0.6 + Math.random() * 0.2)); }
    colliders.circles.push({ x, z, r: rad * 0.9 });
  };
  heap(a.x0 + 2.3, a.z0 + 2.3, 2.4, 1.5); heap(a.x0 + 2.3, a.z1 - 2.3, 2.3, 1.35); heap(a.x0 + 1.3, cz, 1.4, 0.95);
  heap(cx + 1.6, a.z0 + 1.6, 1.8, 1.0); heap(cx + 1.6, a.z1 - 1.6, 1.7, 0.9); heap(a.x1 - 1.7, a.z0 + 1.7, 1.5, 0.85); heap(a.x1 - 1.7, a.z1 - 1.7, 1.5, 0.85);
  heap(cx - 2.6, a.z0 + 1.2, 1.0, 0.5); heap(cx - 2.6, a.z1 - 1.2, 1.0, 0.5); dome(cx + 3.6, cz - 3.0, 0.65, 0.3); dome(cx + 3.6, cz + 3.0, 0.6, 0.28);
  // towers of coins round the roped-off pedestal
  const towers = [];
  for (let i = 0; i < 16; i++) { const ang = Math.PI * 0.35 + i / 15 * Math.PI * 1.3, d = 2.35 + Math.random() * 0.7, x = cx - 2 + Math.cos(ang) * d, z = cz + Math.sin(ang) * d, hh = 0.15 + Math.random() * 0.7;
    towers.push(new THREE.CylinderGeometry(0.1, 0.1, hh, 16).translate(x, hh / 2, z)); if (Math.random() < 0.5) towers.push(new THREE.CylinderGeometry(0.1, 0.1, hh * 0.6, 16).translate(x + 0.21, hh * 0.3, z + R(0.1))); }
  const edge = (() => { const c = mkCanvas(16, 64), g = c.getContext('2d'); for (let y = 0; y < 64; y += 4) { g.fillStyle = '#f0c860'; g.fillRect(0, y, 16, 3); g.fillStyle = '#8a5a14'; g.fillRect(0, y + 3, 16, 1); } const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })();
  for (let i = 0; i < 260; i++) put1(a.x0 + 0.5 + Math.random() * (a.x1 - a.x0 - 1), 0.012, a.z0 + 0.5 + Math.random() * (a.z1 - a.z0 - 1), up, 0.2); // loose coins all over the floor
  // two chests, lids thrown back, heaped over with coins
  const wood = [], band = [];
  for (const [x, z, rot] of [[cx + 4.2, a.z0 + 0.95, 0], [cx + 4.2, a.z1 - 0.95, Math.PI]]) {
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z), put = (geo) => geo.applyMatrix4(m);
    wood.push(put(box(1.3, 0.7, 0.8, 0, 0.35, 0)), put(box(1.3, 0.08, 0.8, 0, 0, 0).rotateX(-1.25).translate(0, 0.98, -0.6)));
    band.push(put(box(0.06, 0.72, 0.82, -0.45, 0.36, 0)), put(box(0.06, 0.72, 0.82, 0.45, 0.36, 0)), put(box(1.32, 0.06, 0.82, 0, 0.7, 0)));
    const w = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyMatrix4(m);
    for (const lx of [-0.3, 0.3]) { const q = w(lx, 0); dome(q.x, q.z, 0.4, 0.3, 0.62, false); } // heaped up over the rim
    for (let i = 0; i < 18; i++) { const q = w(R(1.6), 0.5 + Math.random() * 0.7); put1(q.x, 0.012, q.z, up, 0.3); } // and spilling out in front
    colliders.boxes.push({ minx: x - 0.75, maxx: x + 0.75, minz: z - 0.5, maxz: z + 0.5 });
  }
  const coinMat = new THREE.MeshStandardMaterial({ map: coinFace(), metalness: 0.9, roughness: 0.3, emissive: 0x4a3006, emissiveIntensity: 0.35 });
  const pile = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.022, 8), coinMat, mats.length); mats.forEach((mm, i) => pile.setMatrixAt(i, mm));
  pile.position.set(cx, 0, cz); pile.computeBoundingSphere(); pile.userData.room = 'vault'; // filed into the Vault by name (an instanced mesh's own box doesn't show where its coins are), so it's only drawn in there
  scene.add(pile, meshOf(cores, (() => { const t = coinTex(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.5, metalness: 0.75, roughness: 0.4, side: THREE.DoubleSide }); })()), new THREE.Mesh(mergeGeometries(ni(towers)), new THREE.MeshStandardMaterial({ map: edge, color: 0xffe2a0, metalness: 0.9, roughness: 0.3, emissive: 0x4a3006, emissiveIntensity: 0.3 })), meshOf(wood, M.darkwood), meshOf(band, M.brass));
  // the prize: the Golden Fedora turning on a velvet cushion, roped off, under a beam of light
  const px = cx - 2, posts = [], ropes = [];
  pedestalWith(px, cz, (top) => {
    top.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 32).translate(0, 0.07, 0), M.velvet));
    const prize = makeBean('#000000', 'fedora', '', true).userData.bob.children.find((c) => c.isGroup && c.children.length); // just its hat
    const hatG = new THREE.Group(); if (prize) { prize.position.set(0, 0, 0); hatG.add(prize); } hatG.scale.setScalar(1.4); const hb = new THREE.Box3().setFromObject(hatG), y0 = 0.15 - hb.min.y; hatG.position.y = y0; top.add(hatG);
    const glow = makeGlow(0.5); addHulls(hatG, glow); hatG.traverse((o) => { if (o.isMesh && !o.userData.noHull) { o.userData.vaultHat = true; o.userData.glow = glow; interactables.push(o); } });
    animated.push((t) => { hatG.rotation.y = t * 0.7; hatG.position.y = y0 + 0.05 + Math.sin(t * 1.6) * 0.05; });
    vault.hat = hatG;
  });
  const cnr = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];
  cnr.forEach(([dx, dz], i) => { posts.push(cylY(0.045, 0.95, px + dx, 0.475, cz + dz, 12), cylY(0.17, 0.05, px + dx, 0.025, cz + dz, 20), new THREE.SphereGeometry(0.08, 12, 8).translate(px + dx, 1.0, cz + dz));
    const [ex, ez] = cnr[(i + 1) % 4]; const p0 = new THREE.Vector3(px + dx, 0.9, cz + dz), p1 = new THREE.Vector3(px + ex, 0.9, cz + ez);
    ropes.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p0.clone().lerp(p1, 0.5).setY(0.55), p1), 16, 0.035, 6)); });
  scene.add(meshOf(posts, M.brass), meshOf(ropes, new THREE.MeshStandardMaterial({ color: 0x8a1a1a, roughness: 0.85 })));
  colliders.circles.push({ x: px, z: cz, r: 2.0 });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.4, WH - 1.4, 32, 1, true), lightConeMat()); cone.position.set(px, 1.4 + (WH - 1.4) / 2, cz); scene.add(cone);
  // the way out: the same door from the inside, open on the glow of the Overview
  swingOpen(vaultFront(a.x1, cz, -Math.PI / 2, { title: 'WAY OUT', sub: 'CLICK THE GLOW TO GO BACK TO THE OVERVIEW', lamps: 0, key: 'vaultExit' }), true);
}
let lampLit = null;
function updateVault() {
  if (!vault) return; lampLit ||= new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xffb020, emissiveIntensity: 1.6, metalness: 0.3, roughness: 0.3 }); lampLit.userData.noSepia = true;
  TOKENS.forEach((t, i) => { const L = vault.lamps[i]; if (myFound.has(t.id) || vaultOpen) L.material = lampLit; else if (L.material === lampLit) L.material = new THREE.MeshStandardMaterial({ color: 0x3a3020, metalness: 0.6, roughness: 0.4 }); });
}
function openVault() {
  if (vaultOpen) { enterVault(); return; }
  if (myFound.size < TOKENS.length) { toast(`<b>The Vault</b> needs all ${TOKENS.length} Game mode tokens - you have ${myFound.size}. Press <b>G</b> and find them!`, 3600); return; }
  vaultUnlock();
}
// in and out: a quick fade. Inside you're solo (`inVault`): your bean leaves everyone's screen and nobody else is drawn
function enterVault() {
  if (!vaultOpen || cine) return;
  const first = !vaultSeen; vaultSeen = true; try { localStorage.setItem('rs_vault_seen', '1'); } catch (e) { }
  fadeTo(() => { player.x = VROOM.x1 - 4.2; player.z = VROOM.cz; player.yaw = Math.PI / 2; player.pitch = 0; player.vx = player.vz = 0; if (myRef) myRef.remove();
    player.room = 'vault'; roomBanner('vault'); if (first) hideBanner(); }, true); // the first time in, the prize card instead of the banner
  if (first) setTimeout(() => { chime(); if (vault.hat) { const w = new THREE.Vector3(); vault.hat.getWorldPosition(w); burst(w, 0xffd27a, 140); } prizePanel(); }, 2700);
}
function leaveVault() {
  fadeTo(() => { player.x = VAULT_AT.x + 4.4; player.z = VAULT_AT.z - 0.4; player.yaw = -Math.PI / 2; player.pitch = 0; player.vx = player.vz = 0; lastSent.t = 0; player.room = 'lobby'; roomBanner('lobby'); hideBanner(); }, true);
}
// a deep rumble, made on the fly (low filtered noise); silent when the music is off
function rumble(sec = 2.6) {
  if (!SND.on) return; try { actx ||= new AudioContext(); const t = actx.currentTime, n = Math.floor(actx.sampleRate * sec), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = actx.createBufferSource(), lp = actx.createBiquadFilter(), g = actx.createGain(); src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 140;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.4 * SND.vol, t + 0.3); g.gain.setValueAtTime(1.4 * SND.vol, t + sec - 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    src.connect(lp).connect(g).connect(actx.destination); src.start(t); } catch (e) { }
}
// the 5th token: the ground rumbles, Game mode turns off, and a cutscene in the Overview: the view faces the Vault, eases
// in, and the door swings open on a gold glow. Then it's yours to walk up to and click
function vaultUnlock() {
  if (vaultOpen || cine) return;
  vaultOpen = true; try { localStorage.setItem('rs_vault', 'open'); } catch (e) { }
  cine = { t: -1 }; glide = null; if (modalOpen) closePanel(); hideBanner(); document.body.classList.add('cine');
  rumble(2.8); toast('<b>All five tokens!</b> Something big just unlocked…', 2600);
  const sh = setInterval(() => { player.shake = Math.max(player.shake, 0.9); }, 80); setTimeout(() => clearInterval(sh), 2300);
  setTimeout(() => { setGameMode(false, true); fadeTo(() => { cine = { t: 0, door: false, done: false }; player.vx = player.vz = 0; $('#cine b').classList.add('on'); }); }, 2400);
}
animated.push((t, dt) => {
  if (!cine || cine.t < 0) return; const c = cine; c.t += dt || 0;
  const u = Math.min(1, c.t / 4.4), e = 1 - (1 - u) ** 2; // a slow push in toward the door
  player.x = VAULT_AT.x + 8.2 - 2.6 * e; player.z = VAULT_AT.z + 1.4 - 1.2 * e; player.vx = player.vz = 0;
  const lx = VAULT_AT.x + 0.7, lz = VAULT_AT.z; player.yaw = Math.atan2(-(lx - player.x), -(lz - player.z)); player.pitch = Math.atan2(2.2 - EYE, Math.hypot(lx - player.x, lz - player.z));
  if (!c.door && c.t > 0.9) { c.door = true; thwack(); rumble(2.4); swingOpen(vault); updateVault(); burst(new THREE.Vector3(VAULT_AT.x + 1.2, 2.1, VAULT_AT.z), 0xffd27a, 110); }
  if (c.door && c.t < 3) player.shake = Math.max(player.shake, 0.3);
  if (c.t > 4.6 && !c.done) { c.done = true; vaultCracked(); }
});
function vaultCracked() {
  cine = null; document.body.classList.remove('cine'); $('#cine b').classList.remove('on');
  me.gold = true; me.hat = 'fedora'; try { localStorage.setItem('rs_look', JSON.stringify({ color: me.color, hat: me.hat, gold: true })); } catch (e) { }
  lastSent.t = 0; chime(); toast('<b>The Vault is open!</b> Walk up and click the glow to step inside.', 5200);
}
function prizePanel() {
  openPanel(`<div class="m-top center"><span class="kind">Game mode · the Vault</span></div><div class="trophy"><svg viewBox="0 0 120 70" width="120" height="70"><defs><linearGradient id="gh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e8b84a"/><stop offset="1" stop-color="#8a5a14"/></linearGradient></defs><ellipse cx="60" cy="56" rx="56" ry="11" fill="url(#gh)"/><path d="M30 54 C30 26 38 12 60 12 C82 12 90 26 90 54 Z" fill="url(#gh)"/><path d="M44 16 Q60 26 76 16" stroke="#8a5a14" stroke-width="3" fill="none"/><rect x="30" y="42" width="60" height="9" fill="#5a3a10"/></svg></div>
    <h2 class="center">You cracked the Vault!</h2>
    <p class="lead center">The <b>Golden Fedora</b> is yours. Your bean wears it from now on and everyone in the museum can see it. The Vault stays open for you, so come back any time (you can switch hats on the join card).</p>
    <div class="m-bar"><span class="hint">${closeHint()}</span></div>`, 'quiz');
}
function furnishRoom(rk, r) {
  const [cx, cz] = roomCenter(r), w = (r.x1 - r.x0 + 1) * T, d = (r.y1 - r.y0 + 1) * T;
  const M2 = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  if (rk === 'nook') {
    addLight(cx, cz, 0xffc979, 57, 17.5, 3.5);
    const crate = M2(0x6a523a);
    for (const [x, z, y, rot] of [[0.8, 7.9, 0, 0.2], [1.5, 7.6, 0, -0.3], [1.0, 7.8, 0.6, 0.6], [8.1, 7.9, 0, 0.1], [7.5, 8.0, 0, -0.5]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.6, 0.6), crate); b.position.set(r.x0 * T + x, 0.3 + y, r.y0 * T + z); b.rotation.y = rot; scene.add(b);
    }
    colliders.boxes.push({ minx: r.x0 * T, maxx: r.x0 * T + 2.1, minz: r.y0 * T + 7.0, maxz: r.y0 * T + 9 }, { minx: r.x0 * T + 6.9, maxx: r.x0 * T + 9, minz: r.y0 * T + 7.0, maxz: r.y0 * T + 9 });
    scene.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, WH - 3.75, 5).translate(cx, 3.75 + (WH - 3.75) / 2, cz), M.black));
    scene.add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 20, 1, true).translate(cx, 3.66, cz), new THREE.MeshStandardMaterial({ color: 0x3a4038, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide })));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), M.glass); bulb.position.set(cx, 3.55, cz); scene.add(bulb);
    return;
  }
  if (rk === 'speak') {
    const l1 = addLight(cx - 3, cz, 0xffa060, 60, 16, 3.6); addLight(cx + 4, cz, 0xff8a50, 45, 16, 3.6);
    animated.push((t) => { l1.intensity = 58 + Math.sin(t * 7) * 3 + Math.sin(t * 13) * 2; });
    danceShadows(l1);
    const barX = (58 + 2.5) * T, barZ = 21 * T + T / 2;
    scene.add(new THREE.Mesh(new RoundedBoxGeometry(5 * T, 1.15, 1.1, 2, 0.06).translate(barX, 0.575, barZ), M.darkwood));
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(5 * T + 0.2, 0.06, 1.3).translate(barX, 1.17, barZ), M.brass));
    const bg = []; for (let i = 0; i < 12; i++) bg.push(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 10).translate(58 * T + 0.6 + i * 1.15, 1.38, barZ + (i % 2 ? 0.2 : -0.2)));
    scene.add(new THREE.Mesh(mergeGeometries(ni(bg)), new THREE.MeshStandardMaterial({ color: 0x8a4a14, emissive: 0xff9a30, emissiveIntensity: 1.4, roughness: 0.1 })));
    const candle = new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffa040, emissiveIntensity: 3 });
    for (const [tx, tz] of [[58.5, 19], [62, 19]]) {
      const tbl = new THREE.Group(); tbl.position.set(tx * T, 0, tz * T);
      tbl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 28).translate(0, 0.95, 0), M.darkwood), new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 0.95, 12).translate(0, 0.475, 0), M.brass), new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10).translate(0, 1.07, 0), candle));
      scene.add(tbl); colliders.circles.push({ x: tx * T, z: tz * T, r: 0.85 });
    }
    return;
  }
  if (rk === 'arena') { arenaRoom(r, cx, cz); return; }
  if (rk === 'vault') { vaultRoom(r, cx, cz); return; }
  chandelier(cx, cz, rk === 'lobby' ? 1.3 : 1.1);
  addLight(cx, cz, 0xffc979, rk === 'lobby' ? 570 : 475, 50, 6.2, 2); // warm amber chandelier light; steep falloff: a bright pool in the middle, softer edges
  sconces(r);
  if (rk === 'ref') { finalStations(); runner(r); return; }
  for (const [fx, fz] of [[0.2, 0.22], [0.8, 0.22], [0.2, 0.78], [0.8, 0.78]]) column(r.x0 * T + w * fx, r.y0 * T + d * fz);
  if (rk === 'lobby') {
    // the Final Room's Bib, EQs and Download stations, again here at the start: on the north wall you face when you spawn,
    // between its two wall lamps (smaller name boards, so they clear the lamps); Bib · EQs · Download from left to right
    const nz = r.y0 * T + 0.6, by = (k) => EXHIBITS.find((e) => e.station === k);
    finalStations([['bib', 13.7], ['eqs', 16.5], ['download', 19.3]].map(([k, x]) => ({ ex: by(k), x, z: nz, rot: 0, sw: 2.3 })));
    buildVault(); // Game mode's prize: the Vault, in the middle of the west wall (the back of the museum)
    // a 1920s gramophone in the middle of the Overview: click it to start / stop the jazz record
    pedestalWith(cx, cz - 1.5, (top) => {
      const g = new THREE.Group(); top.add(g); g.rotation.y = Math.PI / 2;
      g.add(new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.26, 0.62, 2, 0.03).translate(0, 0.13, 0), M.darkwood));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.64).translate(0, 0.01, 0), M.gold));
      const rec = new THREE.Group(); rec.position.set(0, 0.275, 0); g.add(rec);
      rec.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.012, 40), M.black), new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 24), new THREE.MeshStandardMaterial({ color: 0x8a2a22, roughness: 0.6 })));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 8).translate(0.24, 0.3, 0.24), M.brass));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6).rotateZ(Math.PI / 2).rotateY(Math.PI / 4).translate(0.14, 0.33, 0.14), M.brass));
      // horn: a flared brass bell on a curved neck, rising from the back corner
      const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(0.025 + 0.36 * Math.pow(t, 2.6), t * 0.62)); }
      const hornM = new THREE.MeshStandardMaterial({ color: 0xc8963c, metalness: 1, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x3a2406, emissiveIntensity: 0.4 });
      const horn = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), hornM); horn.rotation.z = -1.0; horn.position.set(-0.12, 0.62, 0); g.add(horn);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, 0.28, 0.2), new THREE.Vector3(0.0, 0.62, 0.1), new THREE.Vector3(-0.12, 0.62, 0)), 12, 0.025, 8), M.brass));
      const glow = makeGlow(0.4); addHulls(g, glow);
      g.traverse((o) => { if (o.isMesh && !o.userData.noHull) { o.userData.gramophone = true; o.userData.glow = glow; interactables.push(o); } });
      animated.push((t, dt) => { if (SND.on && joined) rec.rotation.y -= (dt || 0.016) * 3.6; });
    });
    const rug = new THREE.Mesh(new THREE.CircleGeometry(5.5, 48), new THREE.MeshStandardMaterial({ map: buildCarpet('#24345a', '#d4ad55'), roughness: 1, envMapIntensity: 0.3 })); rug.rotation.x = -Math.PI / 2; rug.position.set(cx, 0.012, cz - 1.5); scene.add(rug);
    return;
  }
  runner(r);
  bench(cx - 6, cz); bench(cx + 6, cz);
}

// ═════════════════════════ GLOWING EDGES (no post-processing) ═════════════════════════
// The Final Room's four stations, side by side against the east wall (left to right as you walk in): Bib (the card
// catalog), Test (an exam desk), EQs (a chalkboard easel), Final (a newspaper stand with the "Final Edition").
// Each has a lit name board on the wall above it, so it is labeled without hovering.
function drawStationSign(label, sub) {
  const w = 1024, h = 320, c = mkCanvas(w, h), g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1a2a42'); bg.addColorStop(1, '#0f1a2b'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = goldGrad(g, 0, h); g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(32, 32, w - 64, h - 64);
  g.font = `700 150px ${SERIF}`; const tw = Math.min(g.measureText(label).width, w - 260);
  g.fillStyle = '#d4ad55'; for (const sx of [1, -1]) for (let i = 0; i < 3; i++) { g.fillRect(w / 2 + sx * (tw / 2 + 40 + i * 26) - 6, h / 2 - 50 + i * 8, 12, 100 - i * 16); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = goldGrad(g, 60, 210); g.fillText(label, w / 2, 138, w - 200);
  g.fillStyle = '#efe2c0'; g.font = `500 40px ${SANS}`; g.fillText(sub.toUpperCase().split('').join(String.fromCharCode(8202)), w / 2, 250);
  return c;
}
// The Overview has the same Bib, EQs and Download stations too (the very same exhibits), side by side on its south wall.
function finalStations(spots) {
  cpMats();
  const wallX = 74 * T, zc = 11.5 * T, gap = 3.7;
  // where each station stands: by default the Final Room's east wall, all five; `spots` puts a chosen few somewhere else
  spots ||= EXHIBITS.filter((e) => e.station).map((ex, i) => ({ ex, x: wallX - 0.6, z: zc + (i - 2) * gap, rot: -Math.PI / 2 }));
  const paper = (draw, cw = 512, w = 1, h = 1) => { const p = textPlane(w, h, draw, cw, 0.3); p.userData.noHull = true; return p; };
  const builders = {
    bib(g) { // oak card catalog with a green banker's lamp
      const ct = buildCatalog(); ct.wrapS = ct.wrapT = THREE.ClampToEdgeWrapping;
      g.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.4, 0.8).translate(0, 0.9, 0), [M.darkwood, M.darkwood, M.darkwood, M.darkwood, new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6 }), M.darkwood]));
      g.add(meshOf([box(1.8, 0.2, 0.72, 0, 0.1, 0)], M.black), meshOf([box(2.0, 0.05, 0.9, 0, 1.625, 0)], M.gold));
      const lamp = new THREE.Group(); lamp.position.set(0.6, 1.65, 0.05); g.add(lamp);
      lamp.add(meshOf([cylY(0.12, 0.04, 0, 0.02, 0, 16, 0.14), cylY(0.015, 0.36, 0, 0.2, 0, 8)], M.brass));
      const shadeM = new THREE.MeshStandardMaterial({ color: 0x1f5a3a, emissive: 0x2f8a52, emissiveIntensity: 0.5, roughness: 0.2, side: THREE.DoubleSide });
      lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.42, 0), shadeM));
      const lg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: M.washTex, color: 0xffcf8a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      lg.rotation.x = -Math.PI / 2; lg.position.set(0.35, 1.655, 0.1); lg.userData.noHull = true; lg.raycast = () => { }; g.add(lg);
    },
    test(g) { // a school exam desk: slanted top, iron legs, the test paper, a pencil and an inkwell
      const top = new THREE.Group(); top.position.set(0, 0.86, 0.05); top.rotation.x = 0.2; g.add(top);
      top.add(meshOf([box(1.5, 0.06, 0.8)], M.darkwood), meshOf([box(1.52, 0.02, 0.06, 0, 0.04, 0.39)], M.gold));
      const sheet = paper((c, w, h) => {
        paperText(c, w, h, [['FINAL TEST', `700 ${w * 0.1}px ${SERIF}`, w * 0.09], ['The Roaring Society · 5 questions', `400 ${w * 0.042}px ${SANS}`, w * 0.1]], { top: h * 0.11 });
        c.font = `500 ${w * 0.045}px ${SANS}`; c.textAlign = 'left';
        for (let i = 0; i < 5; i++) { const y = h * (0.36 + i * 0.12); c.fillStyle = '#2a1a0a'; c.fillText(`${i + 1}.`, w * 0.1, y); c.fillStyle = 'rgba(42,26,10,0.35)'; c.fillRect(w * 0.18, y - w * 0.03, w * 0.7, 3); c.fillStyle = '#2a1a0a';
          for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(w * (0.24 + k * 0.17), y + w * 0.035, w * 0.022, 0, 7); c.strokeStyle = '#2a1a0a'; c.lineWidth = 2; c.stroke(); c.fillText('ABCD'[k], w * (0.27 + k * 0.17), y + w * 0.05); if (k === (i * 3 + 2) % 4) c.fill(); } }
      }, 512, 0.5, 0.65);
      sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = 0.08; sheet.position.set(-0.2, 0.035, 0); top.add(sheet);
      const pencil = new THREE.Group(); pencil.position.set(0.3, 0.05, 0.05); pencil.rotation.y = 0.5; top.add(pencil);
      pencil.add(meshOf([cylX(0.012, 0.32, 0, 0, 0, 6)], new THREE.MeshStandardMaterial({ color: 0xe0a830, roughness: 0.6 })), meshOf([new THREE.ConeGeometry(0.012, 0.04, 6).rotateZ(-Math.PI / 2).translate(0.18, 0, 0)], CP.white));
      top.add(meshOf([cylY(0.045, 0.07, 0.55, 0.065, -0.22, 14)], CP.glass), meshOf([cylY(0.035, 0.05, 0.55, 0.055, -0.22, 12)], M.black));
      const legs = []; for (const [x, z] of [[-0.66, -0.28], [0.66, -0.28], [-0.66, 0.34], [0.66, 0.34]]) legs.push(cylY(0.025, 0.82, x, 0.41, z, 8)); legs.push(box(1.32, 0.04, 0.04, 0, 0.2, -0.28), box(1.32, 0.04, 0.04, 0, 0.2, 0.34));
      g.add(meshOf(legs, CP.iron));
    },
    eqs(g) { // a chalkboard on a wooden easel with the three Essential Questions chalked on
      const board = paper((c, w, h) => {
        c.fillStyle = '#1f2b25'; c.fillRect(0, 0, w, h); c.globalAlpha = 0.25; c.drawImage(noiseImg, 0, 0, w, h); c.globalAlpha = 1;
        c.fillStyle = 'rgba(240,236,220,0.92)'; c.textAlign = 'center'; c.font = `700 ${w * 0.085}px ${SERIF}`; c.fillText('Our answers', w / 2, h * 0.17);
        c.fillRect(w * 0.3, h * 0.22, w * 0.4, 3);
        c.font = `600 ${w * 0.075}px ${SANS}`; c.textAlign = 'left';
        [['A1', 'The individual and the common good'], ['A2', 'Freedom, equality and dignity'], ['D2', 'Many perspectives']].forEach(([k, t], i) => { const y = h * (0.42 + i * 0.19); c.font = `700 ${w * 0.07}px ${SANS}`; c.fillText(k, w * 0.12, y); c.font = `400 ${w * 0.038}px ${SANS}`; c.fillText(t, w * 0.26, y - w * 0.004, w * 0.64); });
        c.font = `700 ${w * 0.12}px ${SERIF}`; c.textAlign = 'right'; c.fillStyle = 'rgba(240,210,140,0.85)'; c.fillText('?', w * 0.9, h * 0.2);
      }, 512, 1.5, 1.1);
      board.position.set(0, 1.55, 0.02); board.rotation.x = -0.1; g.add(board);
      const fr = [box(1.62, 0.07, 0.06, 0, 0.585, 0), box(1.62, 0.07, 0.06, 0, -0.585, 0), box(0.07, 1.24, 0.06, -0.78, 0, 0), box(0.07, 1.24, 0.06, 0.78, 0, 0)].map((b) => b.rotateX(-0.1).translate(0, 1.55, 0));
      g.add(meshOf(fr, M.darkwood));
      const legs = [box(0.07, 2.4, 0.07).rotateX(-0.1).rotateZ(0.06).translate(-0.62, 1.2, -0.09), box(0.07, 2.4, 0.07).rotateX(-0.1).rotateZ(-0.06).translate(0.62, 1.2, -0.09), box(0.07, 1.85, 0.07).rotateX(0.35).translate(0, 0.88, -0.36), box(1.5, 0.06, 0.12, 0, 0.92, 0.12)];
      g.add(meshOf(legs, M.wood), meshOf([box(0.09, 0.02, 0.02, -0.3, 0.965, 0.14), box(0.07, 0.02, 0.02, -0.15, 0.965, 0.15)], CP.white));
    },
    final(g) { // a newsstand holding the "Final Edition" front page
      g.add(meshOf([box(1.2, 0.95, 0.6, 0, 0.475, -0.05)], M.darkwood), meshOf([box(1.26, 0.04, 0.66, 0, 0.97, -0.05), box(1.26, 0.05, 0.66, 0, 0.025, -0.05)], M.gold));
      const rack = new THREE.Group(); rack.position.set(0, 1.0, 0.05); rack.rotation.x = -0.45; g.add(rack);
      rack.add(meshOf([box(1.1, 1.3, 0.04, 0, 0.62, -0.03), box(1.12, 0.05, 0.08, 0, 0.0, 0.03)], M.darkwood));
      const page = paper((c, w, h) => {
        paperText(c, w, h, [['THE ROARING SOCIETY', `700 ${w * 0.085}px ${SERIF}`, w * 0.07], ['FINAL EDITION · 1915 - 1933', `600 ${w * 0.038}px ${SANS}`, w * 0.09]], { top: h * 0.08, bg: '#ece0c2' });
        c.fillStyle = '#2a1a0a'; c.fillRect(w * 0.06, h * 0.165, w * 0.88, 3); c.fillRect(w * 0.06, h * 0.25, w * 0.88, 2);
        c.textAlign = 'center'; c.font = `700 ${w * 0.11}px ${SERIF}`; c.fillText('EXTRA!', w / 2, h * 0.35);
        c.font = `700 ${w * 0.06}px ${SERIF}`; c.fillText('THE TWENTIES IN REVIEW', w / 2, h * 0.43);
        c.fillStyle = 'rgba(42,26,10,0.32)'; for (let col = 0; col < 3; col++) for (let i = 0; i < 16; i++) c.fillRect(w * (0.07 + col * 0.3), h * (0.5 + i * 0.03), w * (i % 5 === 4 ? 0.16 : 0.26), 3);
      }, 512, 0.9, 1.2);
      page.position.set(0, 0.64, 0.0); rack.add(page);
      g.add(meshOf([box(0.5, 0.12, 0.36, -0.95, 0.06, 0.1), box(0.48, 0.1, 0.34, -0.94, 0.17, 0.12).rotateY(0.1)], CP.paper));
    },
    download(g) { // a "take one" pamphlet rack: three slanted tiers of take-home booklets
      g.add(meshOf([box(1.5, 0.5, 0.6, 0, 0.25, -0.1), box(1.5, 1.55, 0.06, 0, 1.25, -0.37), box(0.06, 1.5, 0.5, -0.74, 1.0, -0.15), box(0.06, 1.5, 0.5, 0.74, 1.0, -0.15)], M.darkwood));
      g.add(meshOf([box(1.56, 0.04, 0.66, 0, 0.5, -0.1), box(1.56, 0.05, 0.1, 0, 2.03, -0.37)], M.gold));
      const covers = [['PANELS', 'Every exhibit, by SWBAT'], ['MCQs', 'Every test question'], ['TAKE ONE', 'The Roaring Society']];
      for (let t = 0; t < 3; t++) {
        const tier = new THREE.Group(); tier.position.set(0, 0.62 + t * 0.46, -0.12 - t * 0.06); tier.rotation.x = -0.35; g.add(tier);
        tier.add(meshOf([box(1.4, 0.03, 0.34, 0, 0, 0), box(1.4, 0.1, 0.03, 0, 0.05, 0.17)], M.wood));
        for (let k = 0; k < 3; k++) {
          const [hd, sub] = covers[(t + k) % 3];
          const b = paper((c, w, h) => { paperText(c, w, h, [['THE ROARING SOCIETY', `600 ${w * 0.07}px ${SANS}`, w * 0.16], [hd, `700 ${w * 0.17}px ${SERIF}`, w * 0.16], [sub, `400 ${w * 0.07}px ${SANS}`, w * 0.1]], { top: h * 0.2, bg: ['#e9dcbc', '#dfe6d8', '#efe0c8'][k] }); c.fillStyle = '#8a6a2a'; c.fillRect(0, h * 0.86, w, h * 0.05); }, 256, 0.34, 0.44);
          b.rotation.x = -Math.PI / 2 + 0.25; b.position.set(-0.45 + k * 0.45, 0.2, 0.0); tier.add(b);
        }
      }
    },
  };
  spots.forEach(({ ex, x, z, rot, sw = 3.0 }) => { // sw: the name board's width (narrower between the Overview's wall lamps)
    const sh = sw * 0.94 / 3;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    builders[ex.station](g);
    // the lit name board on the wall above: BIB, TEST, EQs, FINAL
    const sc = canvasTex(drawStationSign({ bib: 'Bib', test: 'Test', eqs: 'EQs', final: 'Final', download: 'Download' }[ex.station], { bib: 'Works Cited', test: 'Final test · 5 questions', eqs: 'Essential questions', final: 'Summary', download: 'Panels + MCQs · PDF' }[ex.station]));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshStandardMaterial({ map: sc, emissiveMap: sc, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.45 }));
    sign.position.set(0, 3.5, -0.53); sign.userData.noHull = true; g.add(sign);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(sw * 4.4 / 3, sh * 2.2 / 0.94), M.signHalo ||= new THREE.MeshBasicMaterial({ map: M.softRect, color: 0xffcf7a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(0, 3.5, -0.585); halo.userData.noHull = true; halo.raycast = () => { }; g.add(halo);
    const tw = sw + 0.1, ty = sh / 2 + 0.025, tx = sw / 2 + 0.025;
    const trim = meshOf([box(tw, 0.05, 0.06, 0, 3.5 + ty, -0.56), box(tw, 0.05, 0.06, 0, 3.5 - ty, -0.56), box(0.05, sh + 0.06, 0.06, -tx, 3.5, -0.56), box(0.05, sh + 0.06, 0.06, tx, 3.5, -0.56)], M.brass); trim.userData.noHull = true; g.add(trim);
    const glow = makeGlow(0.4), pick = []; g.traverse((o) => { if (o.isMesh && o.material.blending !== THREE.AdditiveBlending) pick.push(o); });
    addHulls(g, glow); const ring = glowRing(sw + 0.1, sh + 0.11, glow); ring.position.set(0, 3.5, -0.5); g.add(ring);
    for (const o of pick) { o.userData.exhibit = ex; o.userData.glow = glow; interactables.push(o); }
    const bx = -Math.sin(rot), bz = -Math.cos(rot); // toward the wall behind it: 0.6 m that way, 0.95 m out into the room, 1.15 m to each side
    colliders.boxes.push(Math.abs(bx) > 0.5 ? { minx: Math.min(x + bx * 0.6, x - bx * 0.95), maxx: Math.max(x + bx * 0.6, x - bx * 0.95), minz: z - 1.15, maxz: z + 1.15 } : { minx: x - 1.15, maxx: x + 1.15, minz: Math.min(z + bz * 0.6, z - bz * 0.95), maxz: Math.max(z + bz * 0.6, z - bz * 0.95) });
  });
}

// Wall pieces get a 9-slice glow ring hugging the frame; 3D centerpieces get an inverted hull
// (back faces pushed out along smoothed normals, additive). Both pulse gently and brighten under the crosshair.
const glows = [];
function makeGlow(base = 0.5) { const ctl = { mats: [], base, level: 0 }; glows.push(ctl); return ctl; }
function tagGlow(ctl, ...objs) { objs.forEach((o) => { o.userData.glow = ctl; }); }
let ringTex = null;
const RING_OUT = 0.34, RING_IN = 0.06;
function glowRingTex() {
  if (ringTex) return ringTex;
  const s = 256, c = mkCanvas(s, s), g = c.getContext('2d'), e = Math.round(s * 0.4 * RING_OUT / (RING_OUT + RING_IN));
  g.strokeStyle = '#fff'; g.shadowColor = '#fff';
  for (const [lw, blur, a] of [[6, 40, 0.7], [5, 16, 0.9], [4, 4, 1]]) { g.globalAlpha = a; g.lineWidth = lw; g.shadowBlur = blur; g.strokeRect(e, e, s - 2 * e, s - 2 * e); }
  ringTex = new THREE.CanvasTexture(c); return ringTex;
}
function glowRing(W, H, ctl, color = 0xffc46a) {
  const xs = [-W / 2 - RING_OUT, -W / 2 + RING_IN, W / 2 - RING_IN, W / 2 + RING_OUT], ys = [-H / 2 - RING_OUT, -H / 2 + RING_IN, H / 2 - RING_IN, H / 2 + RING_OUT], us = [0, 0.4, 0.6, 1];
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { pos.push(xs[i], ys[j], 0); uv.push(us[i], us[j]); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (i === 1 && j === 1) continue; const a = j * 4 + i; idx.push(a, a + 1, a + 5, a, a + 5, a + 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ map: glowRingTex(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  m.userData.noSepia = true; ctl.mats.push(m);
  return new THREE.Mesh(geo, m);
}
function hullMaterial(ctl) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffb257, side: THREE.BackSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  m.userData.noSepia = true;
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * 0.035;'); };
  ctl.mats.push(m); return m;
}
// outline every mesh under `root` (meshes should be unscaled merged geometry)
function addHulls(root, ctl) {
  const mat = hullMaterial(ctl), list = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.noHull && o.geometry.attributes.position.count > 3) list.push(o); });
  for (const o of list) {
    let g = o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g = mergeVertices(g, 1e-3); g.computeVertexNormals();
    const h = new THREE.Mesh(g, mat); h.userData.noHull = true; h.raycast = () => { }; o.add(h);
  }
}
function updateGlows(dt, time) {
  const pulse = 0.78 + 0.22 * Math.sin(time * 2.4), fade = 1 - SEPIA.value, hg = hover?.userData.glow;
  for (const c of glows) {
    c.level += ((hg === c ? 1 : 0) - c.level) * (1 - Math.exp(-dt * 10));
    const o = (c.base * pulse + c.level * 0.75) * fade;
    for (const m of c.mats) { m.opacity = o; m.visible = o > 0.003; }
  }
}

// ═════════════════════════ WALL EXHIBITS ═════════════════════════
const wallVideos = [];
function buildExhibit(ex) {
  if (ex.centerpiece) return buildCenterpiece(ex);
  if (!ex.at) return; // opened from elsewhere (the Works Cited lives in the card catalog)
  const p = wallPose(...ex.at), grp = new THREE.Group(); grp.position.copy(p.pos); grp.rotation.y = p.rot; scene.add(grp);
  const glow = makeGlow(0.6);
  // ── signage (Overview signs, Token Board): a lit enamel board with thin brass trim
  if (ex.sign || ex.tokenBoard) {
    let c; if (ex.tokenBoard) { drawTokenBoard(); c = tokenBoardCanvas; } else c = drawSignBoard(ex);
    const t = canvasTex(c); if (ex.tokenBoard) tokenBoardTex = t;
    const H = c.width > c.height ? 2.1 : 2.5, W = H * c.width / c.height, cy = 2.75;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.45, envMapIntensity: 0.4 }));
    board.position.set(0, cy, 0.07); grp.add(board);
    const fw = 0.05, trim = [[W + fw * 2, fw, 0, H / 2 + fw / 2], [W + fw * 2, fw, 0, -H / 2 - fw / 2], [fw, H, -W / 2 - fw / 2, 0], [fw, H, W / 2 + fw / 2, 0]].map(([pw, ph, px, py]) => new THREE.BoxGeometry(pw, ph, 0.08).translate(px, cy + py, 0.04));
    const tm = new THREE.Mesh(mergeGeometries(ni(trim)), M.brass); grp.add(tm);
    const ring = glowRing(W + fw * 2, H + fw * 2, glow); ring.position.set(0, cy, 0.085); grp.add(ring);
    board.userData.exhibit = tm.userData.exhibit = ex; tagGlow(glow, board, tm); interactables.push(board, tm);
    return;
  }
  // ── framed portrait / cartoon / film
  const maxW = 2.46, maxH = 2.0, cy = 2.65;
  let settled; (roomSettle[ex.room] ||= []).push(new Promise((r) => { settled = r; })); // the room's static meshes are merged once every frame in it has its final shape
  const frameGrp = new THREE.Group(); grp.add(frameGrp);
  const picMat = new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.3, color: 0x333333, emissive: 0xffffff, emissiveIntensity: 0 });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), picMat); pic.position.set(0, cy, 0.06); grp.add(pic);
  const pc = canvasTex(drawPlacard(ex));
  const placard = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.31), new THREE.MeshStandardMaterial({ map: pc, emissiveMap: pc, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.5 }));
  grp.add(placard);
  pic.userData.exhibit = placard.userData.exhibit = ex; tagGlow(glow, pic, placard); interactables.push(pic, placard);
  let frameMesh = null;
  const fit = (aspect) => {
    let w = maxW, h = w / aspect; if (h > maxH) { h = maxH; w = h * aspect; }
    pic.scale.set(w, h, 1); frameGrp.clear(); settledLater(); if (frameMesh) { const i = interactables.indexOf(frameMesh); if (i >= 0) interactables.splice(i, 1); }
    glow.mats.length = 0;
    const fw = 0.12, mat = 0.16, dd = 0.1, W = w + mat * 2, H = h + mat * 2;
    // warm glow behind every artifact so it pops off the wall
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.6, H + 1.6), M.artHalo ||= new THREE.MeshBasicMaterial({ map: M.softRect, color: 0xffcf7a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); // one shared material, so a room's halos merge into one draw
    halo.position.set(0, cy, 0.012); frameGrp.add(halo);
    const matte = new THREE.Mesh(new THREE.PlaneGeometry(W, H), M.mat); matte.position.set(0, cy, 0.045); frameGrp.add(matte);
    const fg = [[W + fw * 2, fw, 0, H / 2 + fw / 2], [W + fw * 2, fw, 0, -H / 2 - fw / 2], [fw, H, -W / 2 - fw / 2, 0], [fw, H, W / 2 + fw / 2, 0]].map(([pw, ph, px, py]) => new THREE.BoxGeometry(pw, ph, dd).translate(px, cy + py, dd / 2));
    frameMesh = new THREE.Mesh(mergeGeometries(ni(fg)), ex.video ? M.black : M.gold); frameMesh.userData.exhibit = ex; tagGlow(glow, frameMesh); interactables.push(frameMesh); frameGrp.add(frameMesh);
    const ring = glowRing(W + fw * 2, H + fw * 2, glow); ring.position.set(0, cy, dd + 0.006); frameGrp.add(ring);
    const lampW = Math.min(W * 0.55, 1.4);
    frameGrp.add(new THREE.Mesh(mergeGeometries(ni([new THREE.CylinderGeometry(0.05, 0.05, lampW, 10).rotateZ(Math.PI / 2).translate(0, cy + H / 2 + 0.34, 0.3), new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6).rotateX(Math.PI / 2).translate(0, cy + H / 2 + 0.34, 0.15)])), M.brass));
    frameGrp.add(new THREE.Mesh(new THREE.BoxGeometry(lampW * 0.9, 0.02, 0.05).translate(0, cy + H / 2 + 0.29, 0.3), M.glass));
    placard.position.set(0, cy - H / 2 - 0.45, 0.03);
    patchTree(frameGrp);
  };
  let settledLater = () => { }; fit(4 / 3); settledLater = () => setTimeout(settled, 0);
  const showImage = () => {
    const src = IMAGES[ex.img]; if (!src) { console.warn('missing image', ex.img); settled(); return; }
    const wall = /nomerge/.test(location.search) ? src : src.replace('assets/img/', 'assets/img/wall/'); // a ready-made 768 px copy (the popup still shows the full file)
    texLoader.load(wall, (t) => { t.image = gpuSize(t.image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; picMat.map = t; picMat.emissiveMap = t; picMat.color.set(0xffffff); picMat.emissiveIntensity = 0.28; picMat.needsUpdate = true; fit(t.image.width / t.image.height); }, undefined, () => settled());
  };
  if (!ex.video) { showImage(); return; }
  // film: plays muted and looping on the wall (only while you're in its room); with sound in the popup
  // only the first frame loads up front (not all ~13 MB of film); the rest streams once you walk into its room
  const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'metadata', crossOrigin: 'anonymous' }); v.setAttribute('muted', '');
  v.addEventListener('loadedmetadata', () => { if (v.readyState < 2) v.currentTime = 0.001; }, { once: true });
  v.addEventListener('loadeddata', () => {
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace;
    picMat.map = t; picMat.emissiveMap = t; picMat.color.set(0xffffff); picMat.emissiveIntensity = 0.32; picMat.needsUpdate = true;
    fit(v.videoWidth / v.videoHeight); ex._hasVideo = true; wallVideos.push({ ex, v });
  }, { once: true });
  v.addEventListener('error', () => { ex._hasVideo = false; showImage(); }, { once: true });
  v.src = ex.video; v.load();
}
// A wall picture is at most ~2.5 m wide and never seen from much closer than arm's length, so its GPU copy is capped at 768 px
// (the popup still shows the full-size file): about a third of the texture memory, the same picture on screen.
function gpuSize(img, max = 768) {
  const k = max / Math.max(img.width, img.height); if (!(k < 1) || /nomerge/.test(location.search)) return img;
  const c = mkCanvas(Math.round(img.width * k), Math.round(img.height * k)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c;
}
function syncWallVideos() {
  for (const { ex, v } of wallVideos) { const want = joined && player.room === ex.room && !(modalOpen && openEx === ex); if (want && v.paused) v.play().catch(() => { }); else if (!want && !v.paused) v.pause(); }
}
// ═════════════════════════ CENTERPIECES (one meaningful object per room) ═════════════════════════
const CP = {};
function cpMats() {
  if (CP.iron) return CP;
  CP.iron = new THREE.MeshStandardMaterial({ color: 0x1e2124, metalness: 0.6, roughness: 0.42 });
  CP.ironGreen = new THREE.MeshStandardMaterial({ color: 0x24332b, metalness: 0.55, roughness: 0.5 });
  CP.copper = new THREE.MeshStandardMaterial({ color: 0xc8743c, metalness: 1, roughness: 0.3, emissive: 0x3a1806, emissiveIntensity: 0.35 });
  CP.white = new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.5 });
  CP.paper = new THREE.MeshStandardMaterial({ color: 0xf1e7cc, roughness: 0.9, emissive: 0x2a2416 });
  CP.red = new THREE.MeshStandardMaterial({ color: 0x8a2a22, roughness: 0.55 });
  CP.coal = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95, flatShading: true });
  CP.stone = new THREE.MeshStandardMaterial({ color: 0x4a423a, roughness: 0.95 });
  CP.leather = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  CP.glass = new THREE.MeshStandardMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0.1, envMapIntensity: 2.5, depthWrite: false });
  CP.lens = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd890, emissiveIntensity: 2 });
  const fc = mkCanvas(128, 64), fg = fc.getContext('2d'); fg.fillStyle = '#0a0300'; fg.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 40; i++) { const x = Math.random() * 128, y = 30 + Math.random() * 34, r = 6 + Math.random() * 16, gr = fg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 3 ? '#ff9a2a' : '#ffd060'); gr.addColorStop(1, 'rgba(255,60,0,0)'); fg.fillStyle = gr; fg.fillRect(x - r, y - r, r * 2, r * 2); }
  const ft = canvasTex(fc); CP.fire = new THREE.MeshStandardMaterial({ color: 0x000000, emissiveMap: ft, emissive: 0xffffff, emissiveIntensity: 1.3 });
  return CP;
}
const lathe = (pts, segs = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cylX = (r, len, x, y, z, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2).translate(x, y, z);
const cylZ = (r, len, x, y, z, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2).translate(x, y, z);
const cylY = (r, h, x, y, z, seg = 24, r2 = r) => new THREE.CylinderGeometry(r, r2, h, seg).translate(x, y, z);
function meshOf(parts, mat) { const m = new THREE.Mesh(mergeGeometries(ni(parts.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }))), mat); return m; }
function textPlane(w, h, draw, cw = 512, emissive = 0.25) {
  const c = mkCanvas(cw, Math.round(cw * h / w)), g = c.getContext('2d'); draw(g, c.width, c.height); const t = canvasTex(c);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: emissive, roughness: 0.8, side: THREE.DoubleSide }));
}
function paperText(g, w, h, lines, opt = {}) {
  g.fillStyle = opt.bg || '#efe3c4'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3; g.drawImage(noiseImg, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#2a1a0a'; g.textAlign = 'center'; let y = opt.top || h * 0.16;
  for (const [txt, font, gap] of lines) { g.font = font; for (const l of wrapText(g, txt, w * 0.84)) { g.fillText(l, w / 2, y); y += gap; } }
}
function wheel(r, x, y, z, parts, rims, spokes = 10) {
  parts.push(cylZ(r * 0.25, 0.1, x, y, z, 16));
  rims.push(new THREE.TorusGeometry(r - 0.025, 0.035, 8, 32).translate(x, y, z));
  for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; parts.push(box(0.03, r * 0.8, 0.04).translate(0, r * 0.45, 0).rotateZ(a).translate(x, y, z)); }
}

const cpModels = new Map();
const quizTags = [];
function buildCenterpiece(ex) {
  cpMats();
  const r = ROOMS[ex.room], [cx, cz] = roomCenter(r), grp = new THREE.Group(); grp.position.set(cx, 0, cz); scene.add(grp);
  const model = new THREE.Group(); grp.add(model);
  let footprint = 2.2, lectern = [-3.1, 0];
  ({ train: buildTrain, ark: buildArk, scales: buildScales, press: buildPress, still: buildStill, mimeo: buildMimeo })[ex.centerpiece](model, (f, l) => { footprint = f; if (l) lectern = l; });
  cpModels.set(ex, model); // the popup's 3D viewer shows a copy of it
  { const l = Math.hypot(lectern[0], lectern[1]) || 1, k = (l + 1.3) / l; ex._stand = { x: cx + lectern[0] * k, z: cz + lectern[1] * k, cx, cz }; } // the guided tour stands you here
  if (TESTS[ex.room]) { // a floating QUIZ tag, like a player's name tag, marks every centerpiece that holds a room test
    grp.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(model), mid = bb.getCenter(new THREE.Vector3()), top = bb.max.y + 0.75;
    const tag = makeLabel('QUIZ'); tag.scale.set(2.4, 0.6, 1); tag.position.set(mid.x - grp.position.x, top, mid.z - grp.position.z); grp.add(tag); quizTags.push(tag);
    animated.push((time) => { tag.position.y = top + Math.sin(time * 1.4) * 0.05; });
  }
  const glow = makeGlow(0.4);
  addHulls(model, glow);
  model.traverse((o) => { if (o.isMesh && !o.userData.noHull) { o.userData.exhibit = ex; o.userData.glow = glow; interactables.push(o); } });
  // brass lectern with the placard, facing the doorway you came in from
  const lec = new THREE.Group(); lec.position.set(lectern[0], 0, lectern[1]); lec.rotation.y = -Math.PI / 2; grp.add(lec);
  lec.add(meshOf([cylY(0.04, 1.0, 0, 0.5, 0, 12), cylY(0.22, 0.04, 0, 0.02, 0, 24)], M.brass));
  const pc = canvasTex(drawPlacard(ex)), plate = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.2), new THREE.MeshStandardMaterial({ map: pc, emissiveMap: pc, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.5 }));
  plate.position.set(0, 1.08, 0.02); plate.rotation.x = -0.6; lec.add(plate);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.26, 0.03), M.black); back.position.set(0, 1.07, 0.0); back.rotation.x = -0.6; lec.add(back);
  plate.userData.exhibit = back.userData.exhibit = ex; tagGlow(glow, plate, back); interactables.push(plate, back);
  if (Array.isArray(footprint)) colliders.boxes.push({ minx: cx - footprint[0], maxx: cx + footprint[0], minz: cz - footprint[1], maxz: cz + footprint[1] });
  else colliders.circles.push({ x: cx, z: cz, r: footprint });
  colliders.circles.push({ x: cx + lectern[0], z: cz + lectern[1], r: 0.3 });
}

// Room 1 - Illinois Central steam locomotive and tender on a length of track, migrants' suitcases on the platform
function buildTrain(root, set) {
  const g = new THREE.Group(); g.rotation.y = Math.PI / 2; root.add(g); // long axis runs north–south so you see it side-on from the door
  const y0 = 0.46, iron = [], brass = [], rims = [], dark = [], red = [];
  g.add(meshOf([box(6.6, 0.22, 1.9, -0.35, 0.11, 0)], M.black), meshOf([box(6.64, 0.04, 1.94, -0.35, 0.22, 0)], M.gold));
  g.add(meshOf([box(6.3, 0.1, 1.4, -0.35, 0.27, 0)], CP.stone));
  const ties = []; for (let i = 0; i < 16; i++) ties.push(box(0.16, 0.06, 1.2, -3.3 + i * 0.4, 0.35, 0)); g.add(meshOf(ties, M.darkwood));
  g.add(meshOf([box(6.2, 0.08, 0.07, -0.35, 0.42, 0.36), box(6.2, 0.08, 0.07, -0.35, 0.42, -0.36)], M.brass));
  // wheels
  for (const z of [0.4, -0.4]) {
    for (const x of [-0.75, -0.05, 0.65]) wheel(0.34, x, y0 + 0.34, z, iron, rims, 12);
    for (const x of [1.5, 1.85]) wheel(0.18, x, y0 + 0.18, z, iron, rims, 8);
    wheel(0.2, -1.45, y0 + 0.2, z, iron, rims, 8);
    for (const x of [-3.15, -2.8, -2.3, -1.95]) wheel(0.17, x, y0 + 0.17, z, iron, rims, 8);
    const zr = z * 1.18; red.push(box(1.5, 0.05, 0.03, -0.05, y0 + 0.24, zr)); red.push(box(0.9, 0.05, 0.03, 0.9, y0 + 0.36, zr).rotateZ(0));
    iron.push(cylX(0.15, 0.5, 1.55, y0 + 0.42, z * 1.2, 16));
  }
  iron.push(box(3.9, 0.2, 0.5, 0.15, y0 + 0.42, 0));
  // boiler, smokebox, firebox, cab
  iron.push(cylX(0.42, 2.4, 0.4, y0 + 1.0, 0, 32)); dark.push(cylX(0.45, 0.45, 1.83, y0 + 1.0, 0, 32), cylX(0.4, 0.04, 2.07, y0 + 1.0, 0, 32));
  for (const x of [-0.5, 0.25, 1.0]) brass.push(new THREE.TorusGeometry(0.425, 0.018, 6, 36).rotateY(Math.PI / 2).translate(x, y0 + 1.0, 0));
  brass.push(new THREE.TorusGeometry(0.4, 0.025, 6, 36).rotateY(Math.PI / 2).translate(2.09, y0 + 1.0, 0));
  iron.push(lathe([[0, 0], [0.11, 0], [0.11, 0.3], [0.16, 0.42], [0.17, 0.48], [0, 0.48]], 20).translate(1.8, y0 + 1.36, 0));
  brass.push(lathe([[0, 0], [0.16, 0], [0.16, 0.14], [0.12, 0.24], [0.04, 0.29], [0, 0.3]], 24).translate(0.85, y0 + 1.36, 0));
  iron.push(lathe([[0, 0], [0.14, 0], [0.14, 0.1], [0.1, 0.18], [0, 0.2]], 20).translate(0.2, y0 + 1.38, 0));
  brass.push(lathe([[0, 0], [0.02, 0], [0.02, 0.06], [0.1, 0.1], [0.12, 0.2], [0.02, 0.22], [0, 0.24]], 20).translate(1.35, y0 + 1.4, 0));
  brass.push(cylY(0.025, 0.2, -0.75, y0 + 1.5, 0.1, 10));
  iron.push(box(0.6, 0.65, 0.95, -1.15, y0 + 0.85, 0));
  iron.push(box(0.95, 1.0, 1.08, -1.4, y0 + 1.3, 0)); dark.push(box(1.12, 0.07, 1.26, -1.42, y0 + 1.84, 0));
  for (const z of [0.545, -0.545]) { dark.push(box(0.3, 0.32, 0.01, -1.55, y0 + 1.42, z), box(0.3, 0.32, 0.01, -1.15, y0 + 1.42, z)); }
  dark.push(box(3.0, 0.05, 0.2, 0.35, y0 + 0.64, 0.52), box(3.0, 0.05, 0.2, 0.35, y0 + 0.64, -0.52));
  // headlight + pilot (cowcatcher)
  iron.push(box(0.26, 0.26, 0.3, 1.95, y0 + 1.58, 0)); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20).rotateY(Math.PI / 2).translate(2.085, y0 + 1.58, 0), CP.lens); lens.userData.noHull = true; g.add(lens);
  const pil = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, 0.42)]);
  red.push(new THREE.ExtrudeGeometry(pil, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.45).translate(2.1, y0 + 0.02, 0));
  // tender
  iron.push(box(1.5, 0.95, 1.1, -2.55, y0 + 0.88, 0), box(1.6, 0.06, 1.18, -2.55, y0 + 1.37, 0), box(1.6, 0.14, 0.7, -2.55, y0 + 0.36, 0));
  const coal = new THREE.IcosahedronGeometry(0.55, 1); coal.scale(1.25, 0.32, 0.85); coal.translate(-2.55, y0 + 1.4, 0); g.add(meshOf([coal], CP.coal));
  g.add(meshOf(iron, CP.iron), meshOf(brass, M.gold), meshOf(rims, CP.white), meshOf(dark, M.black), meshOf(red, CP.red));
  for (const s of [1, -1]) {
    const lt = textPlane(1.3, 0.3, (c, w, h) => { c.fillStyle = '#1e2124'; c.fillRect(0, 0, w, h); c.fillStyle = goldGrad(c, 0, h); let fs = h * 0.5; do { c.font = `700 ${fs}px ${SERIF}`; fs -= 2; } while (c.measureText('ILLINOIS CENTRAL').width > w * 0.92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ILLINOIS CENTRAL', w / 2, h / 2 + 2); }, 512, 0.5);
    lt.position.set(-2.55, y0 + 0.95, s * 0.556); if (s < 0) lt.rotation.y = Math.PI; lt.userData.noHull = true; g.add(lt);
    const num = textPlane(0.36, 0.2, (c, w, h) => { c.fillStyle = '#1e2124'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8c870'; c.font = `700 ${h * 0.62}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1919', w / 2, h / 2 + 2); }, 256, 0.5);
    num.position.set(-1.25, y0 + 1.1, s * 0.546); if (s < 0) num.rotation.y = Math.PI; num.userData.noHull = true; g.add(num);
  }
  // migrants' luggage on the platform, a Chicago Defender on top
  const lug = new THREE.Group(); lug.position.set(-0.5, 0, -1.5); lug.rotation.y = 0.2; g.add(lug);
  [[0.95, 0.32, 0.6, 0, 0x7a5232], [0.78, 0.28, 0.5, 0.32, 0x5d3e24], [0.58, 0.22, 0.42, 0.6, 0x8e6238]].forEach(([w2, h2, d2, y, col], i) => {
    const s = new THREE.Mesh(new RoundedBoxGeometry(w2, h2, d2, 2, 0.04), CP.leather(col)); s.position.y = y + h2 / 2; s.rotation.y = i * 0.25; lug.add(s);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(w2 + 0.012, 0.04, d2 + 0.012), M.brass); strap.position.y = y + h2 / 2; strap.rotation.y = i * 0.25; strap.userData.noHull = true; lug.add(strap);
  });
  const paper = textPlane(0.5, 0.36, (c, w, h) => paperText(c, w, h, [['THE CHICAGO DEFENDER', `700 ${w * 0.075}px ${SERIF}`, w * 0.1], ['"THE GREAT NORTHERN DRIVE"', `600 ${w * 0.05}px ${SANS}`, w * 0.08], ['Jobs in Chicago - train fares - where to stay. Come North!', `${w * 0.045}px "Special Elite"`, w * 0.06]], { top: h * 0.2 }), 512, 0.35);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.4; paper.position.set(0.02, 0.83, 0); paper.userData.noHull = true; lug.add(paper);
  set([2.0, 3.7], [-2.7, -1.8]);
}

// Room 2 - model of the USAT Buford ("Soviet Ark") in a glass case
function shipHull(L, B, D) {
  const N = 28, S = 12, pos = [], col = [], idx = [], cRed = new THREE.Color(0x8a2a1e), cBlk = new THREE.Color(0x1a1a1c), cWht = new THREE.Color(0xe8e2d4);
  const half = (t) => t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2)) : t < 0.14 ? 0.62 + 0.38 * Math.sin(t / 0.14 * Math.PI / 2) : 1;
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = -L / 2 + t * L, w = B / 2 * half(t), sheer = D + 0.05 * t ** 3;
    for (let j = 0; j <= S; j++) {
      const th = -Math.PI / 2 + j / S * Math.PI, sz = Math.sign(Math.sin(th)) * Math.abs(Math.sin(th)) ** 0.45, y = sheer * (1 - Math.abs(Math.cos(th)) ** 0.5);
      pos.push(x, y, w * sz); const c = y < D * 0.35 ? cRed : y < D * 0.42 ? cWht : cBlk; col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, half };
}
function buildArk(root, set) {
  const g = new THREE.Group(); g.rotation.y = Math.PI / 2; root.add(g);
  const L = 2.7, B = 0.36, D = 0.26, top = 0.95;
  g.add(meshOf([box(3.3, top, 1.0, 0, top / 2, 0)], M.darkwood), meshOf([box(3.36, 0.05, 1.06, 0, top, 0), box(3.36, 0.05, 1.06, 0, 0.03, 0)], M.gold));
  g.add(meshOf([box(3.1, 0.06, 0.82, 0, top + 0.03, 0)], new THREE.MeshStandardMaterial({ color: 0x1f3a48, roughness: 0.35, metalness: 0.2 })));
  const ship = new THREE.Group(); ship.position.y = top + 0.12; g.add(ship);
  const { g: hg, half } = shipHull(L, B, D); const hull = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); ship.add(hull);
  const deckShape = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const t = i / 28; deckShape[i ? 'lineTo' : 'moveTo'](-L / 2 + t * L, B / 2 * half(t) * 0.98); } for (let i = 28; i >= 0; i--) { const t = i / 28; deckShape.lineTo(-L / 2 + t * L, -B / 2 * half(t) * 0.98); }
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(deckShape).rotateX(-Math.PI / 2).translate(0, D + 0.004, 0), new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.8 })); ship.add(deck);
  const white = [], buff = [], blk = [];
  white.push(box(0.8, 0.15, 0.27, -0.05, D + 0.075, 0), box(0.46, 0.12, 0.23, 0.08, D + 0.21, 0), box(0.2, 0.1, 0.34, 0.24, D + 0.32, 0), box(0.3, 0.1, 0.22, -0.95, D + 0.05, 0), box(0.22, 0.09, 0.2, 0.95, D + 0.06, 0));
  buff.push(cylY(0.075, 0.46, -0.08, D + 0.45, 0, 20, 0.08)); blk.push(cylY(0.078, 0.07, -0.08, D + 0.65, 0, 20));
  buff.push(cylY(0.02, 0.95, 0.75, D + 0.47, 0, 8, 0.026), cylY(0.02, 0.9, -0.75, D + 0.45, 0, 8, 0.026), box(0.018, 0.018, 0.34, 0.75, D + 0.7, 0), box(0.018, 0.018, 0.32, -0.75, D + 0.66, 0));
  for (const x of [-0.3, 0.15]) for (const z of [0.15, -0.15]) white.push(new THREE.CapsuleGeometry(0.025, 0.14, 4, 8).rotateZ(Math.PI / 2).translate(x, D + 0.2, z));
  for (let i = 0; i < 4; i++) { blk.push(cylY(0.012, 0.06, -0.2 + i * 0.12, D + 0.05, 0.135, 8)); }
  ship.add(meshOf(white, CP.white), meshOf(buff, new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.5 })), meshOf(blk, M.black));
  ship.add(meshOf([box(0.04, 0.12, 0.04, -0.6, -0.06, 0), box(0.04, 0.12, 0.04, 0.6, -0.06, 0)], M.brass));
  ship.traverse((o) => { o.userData.noHull = true; });
  // glass case with brass edges
  const cw = 3.1, ch = 0.95, cd = 0.82, cy = top + 0.06 + ch / 2;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), CP.glass); glass.position.y = cy; glass.userData.noHull = true; g.add(glass);
  const e = 0.025, edges = [];
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) edges.push(box(cw + e, e, e, 0, cy + sy * ch / 2, sz * cd / 2));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) edges.push(box(e, ch, e, sx * cw / 2, cy, sz * cd / 2));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) edges.push(box(e, e, cd, sx * cw / 2, cy + sy * ch / 2, 0));
  g.add(meshOf(edges, M.gold));
  for (const s of [1, -1]) {
    const pl = textPlane(1.4, 0.22, (c, w, h) => { c.fillStyle = goldGrad(c, 0, h); c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a06'; c.font = `700 ${h * 0.36}px ${SERIF}`; c.textAlign = 'center'; c.fillText('U.S.A.T. BUFORD - "THE SOVIET ARK"', w / 2, h * 0.47); c.font = `500 ${h * 0.24}px ${SANS}`; c.fillText('NEW YORK → RUSSIA · DEC. 21, 1919 · 249 DEPORTED', w / 2, h * 0.82); }, 768, 0.4);
    pl.position.set(0, top * 0.6, s * 0.506); if (s < 0) pl.rotation.y = Math.PI; pl.userData.noHull = true; g.add(pl);
  }
  set([0.6, 1.75], [-1.6, 0]);
}

// Room 3 - great Scales of Justice on a stack of law books, with the Bill of Rights unrolled in front
function buildScales(root, set) {
  root.add(meshOf([box(1.7, 0.9, 1.2, 0, 0.45, 0)], M.black), meshOf([box(1.76, 0.05, 1.26, 0, 0.9, 0), box(1.76, 0.05, 1.26, 0, 0.03, 0)], M.gold));
  const books = [[1.15, 0.16, 0.8, 0x6e1f22, 0], [1.05, 0.15, 0.74, 0x24423a, 0.12], [1.12, 0.14, 0.78, 0x2a3558, -0.08], [0.95, 0.13, 0.68, 0x6a4a26, 0.18]];
  let y = 0.925;
  books.forEach(([w, h, d, c, rot]) => {
    const b = new THREE.Group(); b.position.set(0.05, y, -0.1); b.rotation.y = rot; root.add(b);
    b.add(meshOf([box(w, 0.025, d, 0, 0.0125, 0), box(w, 0.025, d, 0, h - 0.0125, 0), box(0.03, h, d, -w / 2 + 0.015, h / 2, 0)], CP.leather(c)));
    b.add(meshOf([box(w - 0.05, h - 0.05, d - 0.04, 0.01, h / 2, 0)], CP.paper));
    const bands = [box(0.035, 0.02, d + 0.004, -w / 2 + 0.015, h * 0.3, 0), box(0.035, 0.02, d + 0.004, -w / 2 + 0.015, h * 0.7, 0)]; const bm = meshOf(bands, M.gold); bm.userData.noHull = true; b.add(bm);
    y += h;
  });
  const sc = new THREE.Group(); sc.position.set(0.05, y, -0.1); root.add(sc);
  const gold = [lathe([[0, 0], [0.3, 0], [0.3, 0.04], [0.22, 0.1], [0.1, 0.16], [0.06, 0.22], [0, 0.22]], 36),
    cylY(0.035, 1.25, 0, 0.84, 0, 16), new THREE.TorusGeometry(0.05, 0.015, 6, 20).rotateX(Math.PI / 2).translate(0, 0.5, 0), new THREE.TorusGeometry(0.05, 0.015, 6, 20).rotateX(Math.PI / 2).translate(0, 1.2, 0),
    new THREE.SphereGeometry(0.07, 16, 10).translate(0, 1.55, 0), lathe([[0, 0], [0.04, 0], [0.01, 0.12], [0, 0.14]], 12).translate(0, 1.6, 0)];
  sc.add(meshOf(gold, M.gold));
  const beam = new THREE.Group(); beam.position.y = 1.44; sc.add(beam);
  beam.add(meshOf([box(1.3, 0.035, 0.035, 0, 0, 0), new THREE.SphereGeometry(0.035, 12, 8).translate(0.66, 0, 0), new THREE.SphereGeometry(0.035, 12, 8).translate(-0.66, 0, 0), cylZ(0.05, 0.08, 0, 0, 0, 16)], M.gold));
  const pans = [];
  for (const s of [1, -1]) {
    const pan = new THREE.Group(); pan.position.x = s * 0.62; beam.add(pan); pans.push(pan);
    const parts = [lathe([[0, -0.62], [0.25, -0.6], [0.27, -0.56], [0.26, -0.55], [0.05, -0.58], [0, -0.58]], 32)];
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, dir = new THREE.Vector3(Math.cos(a) * 0.22, -0.56, Math.sin(a) * 0.22), len = dir.length(); parts.push(new THREE.CylinderGeometry(0.005, 0.005, len, 4).translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))); }
    pan.add(meshOf(parts, M.gold));
  }
  animated.push((t) => { const a = Math.sin(t * 0.55) * 0.07; beam.rotation.z = a; pans.forEach((p) => { p.rotation.z = -a; }); });
  // the Bill of Rights scroll, unrolled and leaning on the plinth
  const scroll = new THREE.Group(); scroll.position.set(-0.62, 0.9, 0.42); scroll.rotation.set(-0.95, -Math.PI / 2 + 0.25, 0, 'YXZ'); root.add(scroll);
  const sheet = textPlane(0.62, 0.46, (c, w, h) => paperText(c, w, h, [['BILL OF RIGHTS', `700 ${w * 0.075}px ${SERIF}`, w * 0.08], ['Amendment I', `italic 500 ${w * 0.045}px ${SERIF}`, w * 0.06], ['Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble, and to petition the Government for a redress of grievances.', `${w * 0.038}px "Special Elite"`, w * 0.05]], { bg: '#ead9b0', top: h * 0.15 }), 640, 0.4);
  sheet.position.y = 0.23; scroll.add(sheet);
  scroll.add(meshOf([cylX(0.03, 0.66, 0, 0.0, 0, 16), cylX(0.03, 0.66, 0, 0.46, 0, 16)], CP.paper), meshOf([cylX(0.012, 0.76, 0, 0.0, 0, 8), cylX(0.012, 0.76, 0, 0.46, 0, 8)], M.darkwood));
  sheet.userData.noHull = true;
  set(1.3, [-2.3, 0]);
}

// Room 4 - a 1919 platen job press, flywheel turning, printing the Left Wing Manifesto
function buildPress(root, set) {
  root.add(meshOf([cylY(1.5, 0.12, 0, 0.06, 0, 40)], M.black), meshOf([new THREE.TorusGeometry(1.5, 0.03, 6, 64).rotateX(Math.PI / 2).translate(0, 0.12, 0)], M.gold));
  const p = new THREE.Group(); p.position.y = 0.12; p.rotation.y = Math.PI / 2; p.scale.setScalar(1.3); root.add(p);
  const prof = new THREE.Shape([[-0.55, 0], [0.55, 0], [0.5, 0.12], [0.32, 0.25], [0.3, 0.85], [0.46, 1.1], [0.42, 1.22], [0.12, 1.24], [-0.02, 1.02], [-0.28, 0.98], [-0.4, 0.3], [-0.5, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)));
  const iron = [], brass = [];
  for (const z of [0.36, -0.36]) iron.push(new THREE.ExtrudeGeometry(prof, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).translate(0, 0, z - 0.04));
  iron.push(box(0.08, 0.62, 0.66, 0.42, 0.92, 0), box(0.4, 0.08, 0.66, 0.0, 0.18, 0), cylZ(0.05, 1.1, -0.12, 0.58, 0, 16));
  const platen = new THREE.Group(); platen.position.set(0.2, 0.62, 0); p.add(platen);
  platen.add(meshOf([box(0.07, 0.56, 0.6, 0, 0.28, 0)], CP.ironGreen));
  iron.push(box(0.6, 0.04, 0.05, -0.55, 0.06, 0.25).rotateZ(0.08));
  const ink = new THREE.Group(); ink.position.set(0.38, 1.36, 0); ink.rotation.z = -0.35; p.add(ink);
  ink.add(meshOf([cylY(0.26, 0.03, 0, 0, 0, 40)], CP.iron)); const inkTop = new THREE.Mesh(new THREE.CircleGeometry(0.25, 40).rotateX(-Math.PI / 2).translate(0, 0.016, 0), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.15, metalness: 0.3 })); inkTop.userData.noHull = true; ink.add(inkTop);
  brass.push(cylZ(0.035, 0.66, 0.28, 1.15, 0, 12), cylZ(0.035, 0.66, 0.34, 1.0, 0, 12));
  // flywheel on the side
  const fly = new THREE.Group(); fly.position.set(-0.12, 0.58, -0.55); p.add(fly);
  const fparts = [new THREE.TorusGeometry(0.5, 0.045, 10, 48), cylZ(0.08, 0.12, 0, 0, 0, 20)];
  for (let i = 0; i < 6; i++) fparts.push(box(0.035, 0.46, 0.03).translate(0, 0.25, 0).rotateZ(i / 6 * Math.PI * 2));
  fly.add(meshOf(fparts, CP.iron));
  // feed board with the manifesto and a stack of fresh sheets
  const feed = new THREE.Group(); feed.position.set(-0.25, 1.0, 0); feed.rotation.z = 0.5; p.add(feed);
  feed.add(meshOf([box(0.5, 0.025, 0.7, 0, 0, 0)], M.darkwood), meshOf([box(0.36, 0.05, 0.5, 0.0, 0.035, 0)], CP.paper));
  const manifesto = (w, h) => (c, cw, chh) => paperText(c, cw, chh, [['THE', `700 ${cw * 0.05}px ${SERIF}`, cw * 0.07], ['LEFT WING', `700 ${cw * 0.12}px ${SERIF}`, cw * 0.13], ['MANIFESTO', `700 ${cw * 0.12}px ${SERIF}`, cw * 0.12], ['Adopted by the Left Wing Section of the Socialist Party, New York, 1919', `${cw * 0.04}px "Special Elite"`, cw * 0.05], ['"…the proletariat must conquer the power of the state…"', `italic ${cw * 0.042}px ${SERIF}`, cw * 0.06]], { top: chh * 0.14 });
  const sheet = textPlane(0.36, 0.5, manifesto(), 512, 0.4); sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = Math.PI / 2; sheet.position.y = 0.062; sheet.userData.noHull = true; feed.add(sheet);
  p.add(meshOf(iron, CP.ironGreen), meshOf(brass, M.brass));
  // printer's table with stacks of The Revolutionary Age
  const tbl = new THREE.Group(); tbl.position.set(0.25, 0, -1.05); root.add(tbl);
  tbl.add(meshOf([box(0.9, 0.05, 0.55, 0, 0.82, 0), box(0.05, 0.8, 0.05, -0.4, 0.4, -0.22), box(0.05, 0.8, 0.05, 0.4, 0.4, -0.22), box(0.05, 0.8, 0.05, -0.4, 0.4, 0.22), box(0.05, 0.8, 0.05, 0.4, 0.4, 0.22)], M.darkwood));
  tbl.add(meshOf([box(0.42, 0.14, 0.32, -0.18, 0.915, 0), box(0.42, 0.22, 0.32, 0.22, 0.955, 0.02).rotateY(0.1)], CP.paper));
  const rev = textPlane(0.42, 0.32, (c, w, h) => paperText(c, w, h, [['THE REVOLUTIONARY AGE', `700 ${w * 0.07}px ${SERIF}`, w * 0.09], ['LEFT WING MANIFESTO', `700 ${w * 0.06}px ${SANS}`, w * 0.08], ['Vol. I · New York · July 5, 1919 · Price 2 cents', `${w * 0.04}px "Special Elite"`, w * 0.05]], { top: h * 0.22 }), 512, 0.4);
  rev.rotation.x = -Math.PI / 2; rev.position.set(-0.18, 0.987, 0); rev.userData.noHull = true; tbl.add(rev);
  animated.push((t) => { fly.rotation.z = -t * 0.9; ink.rotation.y = t * 0.25; platen.rotation.z = -0.2 + Math.sin(t * 0.9) * 0.2; });
  set(1.6, [-2.4, 0]);
}

// Room 5 - a copper moonshine pot still over a brick firebox, coiled worm, barrels and jugs
// The Hideout - a stencil duplicator (mimeograph) on a work table, with leaflets bundled for delivery
function buildMimeo(root, set) {
  const T0 = 0.8, wood = M.darkwood, y = T0;
  const leg = (x, z) => box(0.07, T0 - 0.06, 0.07, x, (T0 - 0.06) / 2, z);
  root.add(meshOf([box(1.9, 0.06, 1.0, 0, T0 - 0.03, 0), leg(-0.88, -0.43), leg(0.88, -0.43), leg(-0.88, 0.43), leg(0.88, 0.43), box(1.76, 0.05, 0.05, 0, 0.18, 0)], wood));
  // the machine: iron base, two side frames, the ink drum, a turning crank, feed board and delivery tray
  root.add(meshOf([box(0.62, 0.06, 0.42, 0, y + 0.03, 0), box(0.04, 0.32, 0.36, -0.27, y + 0.22, 0), box(0.04, 0.32, 0.36, 0.27, y + 0.22, 0)], CP.iron));
  root.add(meshOf([cylX(0.13, 0.5, 0, y + 0.3, 0, 28)], CP.ironGreen), meshOf([cylX(0.135, 0.02, -0.24, y + 0.3, 0, 28), cylX(0.135, 0.02, 0.24, y + 0.3, 0, 28)], M.brass));
  const crank = new THREE.Group(); crank.position.set(0.32, y + 0.3, 0); root.add(crank);
  crank.add(meshOf([cylX(0.02, 0.08, 0, 0, 0, 10), box(0.03, 0.2, 0.03, 0.04, -0.09, 0), cylX(0.025, 0.1, 0.09, -0.18, 0, 10)], M.brass));
  const feed = meshOf([box(0.46, 0.012, 0.34)], CP.iron); feed.position.set(0, y + 0.36, -0.3); feed.rotation.x = 0.45; root.add(feed);
  const blank = meshOf([box(0.4, 0.03, 0.28, 0, 0.02, 0)], CP.paper); blank.position.copy(feed.position); blank.rotation.x = 0.45; root.add(blank);
  root.add(meshOf([box(0.48, 0.012, 0.36, 0, y + 0.07, 0.36)], CP.iron), meshOf([box(0.4, 0.05, 0.28, 0, y + 0.1, 0.36)], CP.paper));
  // tied bundles of leaflets, a few loose ones you can read, an ink can
  const piles = [[-0.62, -0.18, 5], [-0.62, 0.2, 3], [0.66, 0.24, 4]], bundles = [], twine = [];
  for (const [bx, bz, n] of piles) { for (let i = 0; i < n; i++) bundles.push(box(0.3, 0.05, 0.22, bx + (i % 2) * 0.01, T0 + 0.025 + i * 0.05, bz)); twine.push(box(0.012, n * 0.05 + 0.006, 0.226, bx, T0 + n * 0.025, bz), box(0.306, n * 0.05 + 0.006, 0.012, bx, T0 + n * 0.025, bz)); }
  root.add(meshOf(bundles, CP.paper), meshOf(twine, CP.leather(0x9a7a4a)));
  const leaflet = (g, w, h) => paperText(g, w, h, [['WORKERS - ', `700 ${w * 0.11}px ${SERIF}`, w * 0.12], ['WAKE UP!!', `700 ${w * 0.13}px ${SERIF}`, w * 0.17], ['Our reply to the barbaric', `${w * 0.055}px "Special Elite"`, w * 0.07], ['intervention has to be', `${w * 0.055}px "Special Elite"`, w * 0.07], ['a general strike!', `${w * 0.055}px "Special Elite"`, w * 0.1], ['- THE REBELS', `600 ${w * 0.05}px ${SANS}`, w * 0.06]], { top: h * 0.16 });
  [[0.62, -0.22, 0.3], [0.46, -0.1, -0.25], [0.76, -0.02, 0.1]].forEach(([lx, lz, rot], i) => { const p = textPlane(0.24, 0.32, leaflet, 256, 0.3); p.rotation.set(-Math.PI / 2, 0, rot); p.position.set(lx, T0 + 0.003 + i * 0.002, lz); p.userData.noHull = true; root.add(p); });
  root.add(meshOf([cylY(0.07, 0.14, -0.2, T0 + 0.07, 0.36, 16)], CP.iron), meshOf([cylY(0.072, 0.02, -0.2, T0 + 0.15, 0.36, 16)], CP.red));
  // a chair pushed back from the table
  const chair = meshOf([box(0.45, 0.04, 0.42, 0, 0.46, 0), box(0.04, 0.46, 0.04, -0.2, 0.23, -0.18), box(0.04, 0.46, 0.04, 0.2, 0.23, -0.18), box(0.04, 0.46, 0.04, -0.2, 0.23, 0.18), box(0.04, 0.46, 0.04, 0.2, 0.23, 0.18), box(0.45, 0.5, 0.04, 0, 0.73, -0.2)], wood);
  chair.position.set(0.15, 0, -0.95); chair.rotation.y = 0.35; root.add(chair);
  animated.push((t) => { crank.rotation.x = -t * 1.2; });
  set([1.05, 0.75], [-2.9, 0]);
}
function buildStill(root, set) {
  root.add(meshOf([box(3.6, 0.1, 2.4, 0, 0.05, 0)], CP.stone));
  const brickC = mkCanvas(256, 256), bg = brickC.getContext('2d'); bg.fillStyle = '#5a3a2c'; bg.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { bg.fillStyle = ['#8a4a34', '#7a3e2c', '#94553a', '#6e3826'][(r * 7 + c * 3) & 3]; bg.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); }
  const brick = new THREE.MeshStandardMaterial({ map: canvasTex(brickC), roughness: 0.95 });
  const hearth = meshOf([box(1.1, 0.55, 1.1, -0.5, 0.375, 0)], brick); root.add(hearth);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.26).rotateY(-Math.PI / 2).translate(-1.056, 0.3, 0), CP.fire); fire.userData.noHull = true; root.add(fire);
  animated.push((t) => { CP.fire.emissiveIntensity = 1.2 + Math.sin(t * 9) * 0.25 + Math.sin(t * 23) * 0.15; });
  const cop = [];
  cop.push(lathe([[0, 0], [0.38, 0.02], [0.5, 0.18], [0.53, 0.4], [0.46, 0.62], [0.24, 0.78], [0.13, 0.82], [0.13, 0.86], [0, 0.86]], 40).translate(-0.5, 0.65, 0));
  cop.push(lathe([[0, 0], [0.15, 0], [0.24, 0.08], [0.27, 0.2], [0.2, 0.33], [0.07, 0.4], [0.05, 0.46], [0, 0.46]], 32).translate(-0.5, 1.5, 0));
  for (const yy of [0.67, 1.27]) cop.push(new THREE.TorusGeometry(yy < 1 ? 0.39 : 0.4, 0.012, 6, 40).rotateX(Math.PI / 2).translate(-0.5, yy, 0));
  const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.5, 1.92, 0), new THREE.Vector3(-0.38, 2.04, 0), new THREE.Vector3(0.1, 2.0, 0), new THREE.Vector3(0.55, 1.75, 0), new THREE.Vector3(0.85, 1.42, 0)]);
  cop.push(new THREE.TubeGeometry(arm, 40, 0.035, 10, false));
  const helix = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 3.2; helix.push(new THREE.Vector3(0.9 + Math.cos(a) * 0.24, 1.42 - t * 0.5, Math.sin(a) * 0.24)); }
  cop.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 220, 0.022, 8, false));
  cop.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.25, 0.32, 0), new THREE.Vector3(1.45, 0.3, 0), new THREE.Vector3(1.55, 0.24, 0)]), 10, 0.016, 8, false));
  root.add(meshOf(cop, CP.copper));
  const barrel = (h, r) => lathe([[0, 0], [r * 0.86, 0], [r * 0.95, h * 0.2], [r, h * 0.5], [r * 0.95, h * 0.8], [r * 0.86, h], [0, h]], 28);
  const wood = [], hoops = [];
  const addBarrel = (h, r, m4) => { wood.push(barrel(h, r).applyMatrix4(m4)); for (const f of [0.12, 0.4, 0.6, 0.88]) hoops.push(new THREE.TorusGeometry(r * (f > 0.3 && f < 0.7 ? 1.0 : 0.92), 0.012, 6, 32).rotateX(Math.PI / 2).translate(0, h * f, 0).applyMatrix4(m4)); };
  addBarrel(0.9, 0.38, new THREE.Matrix4().makeTranslation(0.9, 0.1, 0));
  addBarrel(0.8, 0.32, new THREE.Matrix4().makeTranslation(0.45, 0.42, -0.95).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  addBarrel(0.8, 0.32, new THREE.Matrix4().makeTranslation(-0.85, 0.1, -0.82));
  root.add(meshOf(wood, M.darkwood), meshOf(hoops, M.black));
  const jugM = new THREE.MeshStandardMaterial({ color: 0xd8c8a4, roughness: 0.55 }), jugTop = new THREE.MeshStandardMaterial({ color: 0x6a4424, roughness: 0.5 });
  const jugs = [], tops = [];
  for (const [jx, jz, s] of [[1.6, 0.05, 1], [1.45, 0.55, 0.85], [0.35, -0.85, 0.9], [1.25, -0.7, 1.05]]) {
    jugs.push(lathe([[0, 0], [0.13, 0], [0.16, 0.12], [0.15, 0.2]], 20).scale(s, s, s).translate(jx, 0.1, jz));
    tops.push(lathe([[0.15, 0.2], [0.12, 0.27], [0.05, 0.32], [0.035, 0.38], [0.04, 0.4], [0, 0.4]], 20).scale(s, s, s).translate(jx, 0.1, jz), new THREE.TorusGeometry(0.06, 0.012, 6, 12).scale(s, s, s).translate(jx + 0.06 * s, 0.1 + 0.3 * s, jz));
  }
  root.add(meshOf(jugs, jugM), meshOf(tops, jugTop));
  const xxx = textPlane(0.12, 0.07, (c, w, h) => { c.fillStyle = '#d8c8a4'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2410'; c.font = `700 ${h * 0.75}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('XXX', w / 2, h / 2 + 2); }, 128, 0.3);
  xxx.position.set(1.6 - 0.165, 0.2, 0.05); xxx.rotation.y = -Math.PI / 2; xxx.userData.noHull = true; root.add(xxx);
  set(1.9, [-2.6, 0]);
}
function buildTokens() {
  const face = canvasTex((() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#f0b43a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#a8681a'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke(); g.save(); g.translate(128, 128); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = '#c98420'; g.fillRect(54, -3, 30, 6); } g.restore(); g.fillStyle = '#7a4a0a'; g.font = `700 80px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', 128, 134); return c; })());
  const rim = new THREE.MeshStandardMaterial({ color: 0xe8a23a, roughness: 0.45, metalness: 0.4, emissive: 0x8a4a00, emissiveIntensity: 0.4 });
  const faceM = new THREE.MeshStandardMaterial({ map: face, roughness: 0.45, metalness: 0.3, emissive: 0xffa020, emissiveMap: face, emissiveIntensity: 0.35 });
  rim.userData.noSepia = faceM.userData.noSepia = true;
  for (const t of TOKENS) {
    const c = tileCenter(...t.at), grp = new THREE.Group(); grp.position.set(c.x + (t.off?.[0] || 0) * 0.85, 0.55, c.z + (t.off?.[1] || 0) * 0.85);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 40), [rim, faceM, faceM]); coin.rotation.x = Math.PI / 2; grp.add(coin);
    coin.userData.token = t; interactables.push(coin); grp.visible = false; scene.add(grp);
    tokenObjs[t.id] = { grp, coin, t, lockUntil: 0 };
    const ph = c.x * 0.1; animated.push((time) => { coin.rotation.z = time * 1.6 + ph; grp.position.y = 0.55 + Math.sin(time * 2 + ph) * 0.06; });
  }
}

// ═════════════════════════ COLLECTIBLE ITEMS ═════════════════════════
// One small 1920s object hidden in each of the 8 rooms (ITEMS in content.js). It floats, turns slowly and glows like
// everything clickable; click it from close by to pick it up and it fills its box in the inventory at the bottom of the
// screen (kept in rs_items). All 8 turn the inventory into the Final Boss button.
const ITEM_MODELS = {
  record() { // a 78 rpm jazz record: black shellac, red label
    const face = canvasTex((() => { const c = mkCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; for (let r = 48; r < 126; r += 3) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.fillStyle = '#a02c20'; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill(); g.strokeStyle = '#e8c070'; g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 38, 0, 7); g.stroke();
      g.fillStyle = '#f0d590'; g.textAlign = 'center'; g.font = `700 18px ${SERIF}`; g.fillText('JAZZ', 128, 122); g.font = `500 10px ${SANS}`; g.fillText('78 RPM', 128, 148);
      g.fillStyle = '#000'; g.beginPath(); g.arc(128, 128, 4, 0, 7); g.fill(); return c; })());
    const faceM = new THREE.MeshStandardMaterial({ map: face, roughness: 0.3, metalness: 0.1 }), edge = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 });
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.014, 48).rotateX(Math.PI / 2), [edge, faceM, faceM])); return g;
  },
  suitcase() { // a cardboard suitcase with leather straps, brass corners and a handle
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.38, 0.18, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: 0.75 })));
    g.add(meshOf([box(0.045, 0.39, 0.19, -0.16), box(0.045, 0.39, 0.19, 0.16), new THREE.TorusGeometry(0.075, 0.016, 8, 20, Math.PI).translate(0, 0.19, 0)], new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.6 })));
    g.add(meshOf([...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => box(0.05, 0.05, 0.19, sx * 0.26, sy * 0.17))), box(0.05, 0.035, 0.02, -0.08, 0.17, 0.09), box(0.05, 0.035, 0.02, 0.08, 0.17, 0.09)], M.brass));
    return g;
  },
  placard() { // a picket sign from the 1919 strikes
    const g = new THREE.Group();
    g.add(meshOf([cylY(0.018, 0.62, 0, -0.32, -0.02, 8)], M.wood), meshOf([box(0.58, 0.38, 0.02)], M.wood));
    const board = textPlane(0.56, 0.36, (c, w, h) => { paperText(c, w, h, [['STRIKE!', `700 ${w * 0.2}px ${SERIF}`, w * 0.15], ['UNION WAGES', `600 ${w * 0.075}px ${SANS}`, w * 0.1]], { top: h * 0.46 }); c.strokeStyle = '#8a2a22'; c.lineWidth = w * 0.03; c.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88); }, 256, 0.3);
    board.position.z = 0.012; g.add(board);
    return g;
  },
  roller() { // a hand ink roller for the hidden press
    const g = new THREE.Group();
    g.add(meshOf([cylX(0.065, 0.32, 0, 0, 0, 24)], new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.35 })));
    g.add(meshOf([cylX(0.014, 0.38, 0, 0, 0, 8), box(0.016, 0.17, 0.022, -0.185, 0.085, 0), box(0.016, 0.17, 0.022, 0.185, 0.085, 0), box(0.386, 0.022, 0.03, 0, 0.17, 0), cylY(0.013, 0.08, 0, 0.21, 0, 8)], M.brass));
    g.add(meshOf([cylY(0.03, 0.26, 0, 0.37, 0, 14, 0.024)], M.darkwood));
    return g;
  },
  scroll() { // the Bill of Rights, half unrolled
    const g = new THREE.Group();
    g.add(textPlane(0.4, 0.5, (c, w, h) => { paperText(c, w, h, [['Bill of Rights', `700 ${w * 0.11}px ${SERIF}`, w * 0.1], ['Congress shall make no law … abridging the freedom of speech', `italic 400 ${w * 0.055}px ${SERIF}`, w * 0.07]], { top: h * 0.2, bg: '#ead9b0' }); c.fillStyle = 'rgba(42,26,10,0.3)'; for (let i = 0; i < 8; i++) c.fillRect(w * 0.12, h * (0.6 + i * 0.045), w * (i % 4 === 3 ? 0.4 : 0.76), 2); }, 256, 0.3));
    g.add(meshOf([cylX(0.032, 0.44, 0, 0.26, 0, 16), cylX(0.032, 0.44, 0, -0.26, 0, 16)], CP.paper));
    g.add(meshOf([0.25, -0.25].flatMap((x) => [0.26, -0.26].map((y) => new THREE.SphereGeometry(0.026, 10, 8).translate(x, y, 0))), M.gold));
    return g;
  },
  gavel() { // a judge's gavel
    const g = new THREE.Group();
    g.add(meshOf([cylX(0.07, 0.28, 0, 0.15, 0, 20), cylY(0.018, 0.4, 0, -0.07, 0, 10), new THREE.SphereGeometry(0.03, 10, 8).translate(0, -0.27, 0)], M.darkwood));
    g.add(meshOf([cylX(0.073, 0.025, -0.085, 0.15, 0, 20), cylX(0.073, 0.025, 0.085, 0.15, 0, 20)], M.brass));
    return g;
  },
  flask() { // a silver hip flask with a leather band
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.32, 0.075, 3, 0.03), new THREE.MeshStandardMaterial({ color: 0xcfd3d6, metalness: 1, roughness: 0.22 })));
    g.add(meshOf([cylY(0.03, 0.03, 0, 0.175, 0, 16), cylY(0.036, 0.05, 0, 0.21, 0, 16)], M.brass));
    g.add(meshOf([box(0.2, 0.2, 0.08, 0, -0.02, 0)], new THREE.MeshStandardMaterial({ color: 0x5a3418, roughness: 0.7 })));
    return g;
  },
  headband() { // a flapper's beaded headband with a feather
    const g = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.x = 0.45; g.add(tilt);
    tilt.add(meshOf([new THREE.TorusGeometry(0.17, 0.02, 8, 40).rotateX(Math.PI / 2)], M.gold));
    tilt.add(meshOf([...Array(16)].map((_, i) => new THREE.SphereGeometry(0.014, 6, 5).translate(Math.cos(i / 16 * Math.PI * 2) * 0.17, -0.03, Math.sin(i / 16 * Math.PI * 2) * 0.17)), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.2 })));
    tilt.add(meshOf([new THREE.SphereGeometry(0.04, 14, 10).translate(0, 0, 0.17)], new THREE.MeshStandardMaterial({ color: 0x2aa39a, emissive: 0x0d4a44, roughness: 0.15, metalness: 0.3 })));
    tilt.add(meshOf([new THREE.SphereGeometry(0.06, 16, 12).scale(0.5, 2.8, 0.14).rotateZ(-0.3).translate(0.05, 0.16, 0.17)], new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9, side: THREE.DoubleSide })));
    return g;
  },
};
const itemObjs = {};
function buildItems() {
  cpMats();
  for (const it of ITEMS) {
    const grp = new THREE.Group(); grp.position.set(it.at[0] * T, it.y, it.at[1] * T);
    const model = ITEM_MODELS[it.model](); grp.add(model);
    const glow = makeGlow(0.55); addHulls(model, glow);
    model.traverse((o) => { if (o.isMesh && !o.userData.noHull) { o.userData.item = it; o.userData.glow = glow; interactables.push(o); } });
    // a soft gold shimmer behind it, so it catches the eye from across the room
    const halo = new THREE.Sprite(M.itemHalo ||= new THREE.SpriteMaterial({ map: M.washTex, color: 0xffd27a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(1.2, 1.2, 1); halo.raycast = () => { }; grp.add(halo);
    grp.visible = !myItems.has(it.id); scene.add(grp); itemObjs[it.id] = { grp, it };
    const ph = it.at[0]; animated.push((time) => { model.rotation.y = time * 1.1 + ph; model.position.y = Math.sin(time * 1.8 + ph) * 0.06; });
  }
}
// the inventory's pictures: each item drawn once on its own little stage (a throwaway renderer, transparent background)
const itemIcons = {};
async function renderItemIcons() { // after the page is ready, one item at a time (a short pause between), so it never holds up Enter or stalls the landing page
  try {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(96, 96, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
    s.add(new THREE.HemisphereLight(0xfff0d8, 0x4a3a2a, 2.2)); const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(1.5, 2, 3); s.add(dl);
    for (const it of ITEMS) {
      const m = ITEM_MODELS[it.model](); m.rotation.y = -0.45; s.add(m);
      const soft = (x) => { const c = x.clone(); if (c.metalness > 0.4) { c.metalness = 0.35; c.roughness = 0.35; } return c; }; // no room reflections here: metals would come out black
      m.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(soft) : soft(o.material); });
      const sph = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
      cam.position.set(sph.center.x, sph.center.y + sph.radius * 0.35, sph.center.z + sph.radius / Math.tan(15 * Math.PI / 180) * 1.02); cam.lookAt(sph.center);
      r.render(s, cam); itemIcons[it.id] = r.domElement.toDataURL('image/png'); s.remove(m);
      await new Promise((ok) => setTimeout(ok, 40));
    }
    r.dispose(); r.forceContextLoss();
  } catch (e) { console.warn('item icons failed', e); }
}

// ═════════════════════════ AVATARS ═════════════════════════
const AVATAR_SCALE = EYE / 1.1; // bean eye height as modelled → the camera's eye height
const HATS = ['fedora', 'boater', 'cloche', 'flatcap'];
const COLORS = ['#e8b04a', '#d9604a', '#4fa3a5', '#7a6fd0', '#e27fa0', '#6fb35a', '#e9e2d0', '#3b6fb6'];
function makeLabel(text) {
  const c = mkCanvas(512, 128), g = c.getContext('2d'); g.font = `500 50px ${SANS}`; const tw = Math.min(480, g.measureText(text).width + 60);
  g.fillStyle = 'rgba(12,14,20,0.75)'; g.beginPath(); g.roundRect((512 - tw) / 2, 22, tw, 84, 42); g.fill(); g.strokeStyle = '#d4ad55'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#f6ecd2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(c), transparent: true })); s.scale.set(1.6, 0.4, 1); return s;
}
let goldHat = null; // the Vault's prize: the same hat, solid gold
function makeBean(color, hat, name, gold = false) {
  const grp = new THREE.Group(), bob = new THREE.Group(); grp.add(bob);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.72, 6, 18), new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.05, envMapIntensity: 1.2 })); body.position.y = 0.72; bob.add(body);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), pupil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
  for (const sx of [-0.12, 0.12]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), white); e.position.set(sx, 1.1, -0.31); e.scale.z = 0.6; bob.add(e); const pp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), pupil); pp.position.set(sx, 1.1, -0.36); bob.add(pp); }
  const ck = new THREE.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.45 });
  for (const sx of [-0.2, 0.2]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), ck); m.position.set(sx, 0.98, -0.345); m.rotation.y = Math.PI + sx * 1.6; bob.add(m); }
  const h = new THREE.Group(); h.position.y = 1.38; bob.add(h);
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.8 }), band = new THREE.MeshStandardMaterial({ color: 0x8a2222, roughness: 0.6 });
  if (hat === 'fedora') { h.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.24, 20).translate(0, 0.12, 0), dark), new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 28), dark), new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.252, 0.06, 20).translate(0, 0.04, 0), band)); h.rotation.z = 0.08; }
  if (hat === 'boater') { const straw = new THREE.MeshStandardMaterial({ color: 0xe0c27a, roughness: 0.9 }); h.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24).translate(0, 0.07, 0), straw), new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.02, 28), straw), new THREE.Mesh(new THREE.CylinderGeometry(0.243, 0.243, 0.05, 24).translate(0, 0.035, 0), new THREE.MeshStandardMaterial({ color: 0x111111 }))); }
  if (hat === 'cloche') { const cm = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0.5, -0.1, -0.15), roughness: 0.8 }); h.add(new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.1, 0), cm), new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 28).rotateX(Math.PI / 2).translate(0, -0.1, 0), cm), new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).translate(0.25, 0, -0.15), band)); }
  if (hat === 'flatcap') { const cm = new THREE.MeshStandardMaterial({ color: 0x5a5046, roughness: 0.95 }); const top = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cm); top.scale.y = 0.45; top.position.y = -0.04; h.add(top); h.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20, 1, false, Math.PI / 2, Math.PI).translate(0, -0.04, -0.2), cm)); }
  if (gold) { if (!goldHat) { goldHat = new THREE.MeshStandardMaterial({ color: 0xf2c556, metalness: 1, roughness: 0.2, emissive: 0x8a5a14, emissiveIntensity: 0.7, envMapIntensity: 1.6 }); goldHat.userData.envDim = true; } h.traverse((o) => { if (o.isMesh) o.material = goldHat; }); }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ map: M.washTex, color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.015; grp.add(shadow);
  let label = null; if (name) { label = makeLabel(name); label.position.y = 2.0; grp.add(label); }
  grp.userData = { body, bob, label, shadow };
  return grp;
}

// ═════════════════════════ PLAYER ═════════════════════════
const player = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, lean: 0, room: null, kx: 0, kz: 0, shake: 0, hp: 100 };
const keys = {};
let joined = false, modalOpen = false, gameMode = false;
const me = { name: '', color: COLORS[0], hat: 'fedora', gold: false }; // gold: the Golden Fedora from the Vault
try { me.gold = localStorage.getItem('rs_vault') === 'open'; } catch (e) { }
const visited = new Set(), seenExhibits = new Set();
// The token hunt resets every day at 12 AM (the visitor's local midnight): claims live under tokens/<day>, and your own finds are kept per day.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let tokenDay = today();
let myFound = new Set();
try { JSON.parse(localStorage.getItem('rs_seen') || '[]').forEach((i) => seenExhibits.add(i)); JSON.parse(localStorage.getItem('rs_visited') || '[]').forEach((i) => visited.add(i)); const f = JSON.parse(localStorage.getItem('rs_found3') || 'null'); if (f && f.day === tokenDay) myFound = new Set(f.ids); } catch (e) { }
let testBest = {}; try { testBest = JSON.parse(localStorage.getItem('rs_tests') || '{}') || {}; } catch (e) { }
// the 8 collectible items you've picked up (kept for good, not per day) and whether you've beaten the Final Boss
const myItems = new Set(); let bossWon = false; try { JSON.parse(localStorage.getItem('rs_items') || '[]').forEach((i) => ITEMS.some((x) => x.id === i) && myItems.add(i)); bossWon = localStorage.getItem('rs_boss') === 'won'; } catch (e) { }
const save = () => { try { localStorage.setItem('rs_tests', JSON.stringify(testBest)); localStorage.setItem('rs_items', JSON.stringify([...myItems])); if (bossWon) localStorage.setItem('rs_boss', 'won'); localStorage.setItem('rs_seen', JSON.stringify([...seenExhibits])); localStorage.setItem('rs_visited', JSON.stringify([...visited])); localStorage.setItem('rs_found3', JSON.stringify({ day: tokenDay, ids: [...myFound] })); } catch (e) { } };
function teleport(rk) { const r = ROOMS[rk]; const [tx, ty, yaw] = r.spawn; const c = tileCenter(tx, ty); player.x = c.x; player.z = c.z; player.yaw = yaw; player.pitch = 0; player.vx = player.vz = 0; }
function blocked(x, z) {
  const R = 0.32;
  for (const [ox, oz] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (!walkable(Math.floor((x + ox) / T), Math.floor((z + oz) / T))) return true;
  for (const c of colliders.circles) if (Math.hypot(x - c.x, z - c.z) < c.r + R) return true;
  for (const b of colliders.boxes) if (x > b.minx - R && x < b.maxx + R && z > b.minz - R && z < b.maxz + R) return true;
  return false;
}
function updatePlayer(dt) {
  player.shake = Math.max(0, player.shake - dt * 3);
  if (!joined || modalOpen || dead || cine) { player.vx *= 0.8; player.vz *= 0.8; player.lean *= 0.85; return; }
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x, turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
  player.yaw += turn * 2.1 * dt;
  const sy = Math.sin(player.yaw), cyw = Math.cos(player.yaw), mx = -sy * fwd + cyw * str, mz = -cyw * fwd - sy * str, ml = Math.hypot(mx, mz) || 1, mag = Math.min(1, Math.hypot(fwd, str)), mv = mag > 0.08 ? 5 * mag : 0;
  // a bit Fall Guys: speed builds up and glides away (no instant stops), walls bounce you back a touch, and the view
  // hops, sways and leans into strafes and turns (`frame` applies the lean)
  const k = 1 - Math.exp(-dt * (mv ? 6 : 3.2)); player.vx += ((mx / ml) * mv - player.vx) * k; player.vz += ((mz / ml) * mv - player.vz) * k;
  const sp = Math.hypot(player.vx, player.vz);
  const nx = player.x + player.vx * dt; if (!blocked(nx, player.z)) player.x = nx; else { if (Math.abs(player.vx) > 2.5) player.shake = Math.max(player.shake, 0.35); player.vx *= -0.35; }
  const nz = player.z + player.vz * dt; if (!blocked(player.x, nz)) player.z = nz; else { if (Math.abs(player.vz) > 2.5) player.shake = Math.max(player.shake, 0.35); player.vz *= -0.35; }
  player.bob += sp * dt * 2.2;
  const lat = player.vx * cyw - player.vz * sy; player.lean += ((-lat * 0.012 + turn * 0.021) - player.lean) * (1 - Math.exp(-dt * 6));
}

// a hit from another player shoves you: a fast slide that dies away in about half a second, stopped by walls like walking is.
// It runs on its own timer, not the drawing loop, so it happens even when your window is behind another one or minimized
// (like being hit in Minecraft while tabbed out); a throttled timer just catches up in small steps, so walls still stop you.
let kbTimer = 0, kbLast = 0;
function startKnockback() {
  kbLast = performance.now(); if (kbTimer) return;
  kbTimer = setInterval(() => {
    const now = performance.now(); let t = Math.min(1.5, (now - kbLast) / 1000); kbLast = now;
    while (t > 0 && (player.kx || player.kz)) { const st = Math.min(t, 1 / 60); knockback(st); t -= st; }
    const done = !player.kx && !player.kz; if (done) lastSent.t = 0; netTick(now); // everyone sees you slide (and exactly where you land), even if your page isn't drawing
    if (done) { clearInterval(kbTimer); kbTimer = 0; }
  }, 16);
}
function knockback(dt) {
  if (Math.abs(player.kx) + Math.abs(player.kz) < 0.05) { player.kx = player.kz = 0; return; }
  const nx = player.x + player.kx * dt; if (!blocked(nx, player.z)) player.x = nx; else player.kx *= -0.3;
  const nz = player.z + player.kz * dt; if (!blocked(player.x, nz)) player.z = nz; else player.kz *= -0.3;
  const f = Math.exp(-dt * 6); player.kx *= f; player.kz *= f;
}

// ═════════════════════════ NETWORK (Firebase) ═════════════════════════
const fbOn = !!(CFG.firebase && CFG.firebase.apiKey && window.firebase);
let db = null, uid = 'local-' + Math.random().toString(36).slice(2, 9), myRef = null;
const others = new Map(), tokenClaims = {};
async function initNet() {
  if (!fbOn) { try { const c = JSON.parse(localStorage.getItem('rs_claims3') || 'null'); if (c && c.day === tokenDay) Object.assign(tokenClaims, c.claims); } catch (e) { } drawTokenBoard(); $('#online').textContent = 'Solo mode'; $('#join-online').textContent = 'Solo preview · multiplayer needs Firebase'; return; }
  try {
    firebase.initializeApp(CFG.firebase); const cred = await firebase.auth().signInAnonymously(); uid = cred.user.uid; db = firebase.database();
    db.ref('players').on('value', (snap) => {
      const all = snap.val() || {}, now = Date.now(), live = Object.entries(all).filter(([, p]) => p && now - (p.t || 0) < 120000);
      $('#online').textContent = `${live.length} online`;
      $('#join-online').textContent = live.length ? `${live.length} ${live.length === 1 ? 'person is' : 'people are'} inside right now` : 'Be the first one inside';
      const ids = new Set(); for (const [id, p] of live) { if (id === uid) continue; ids.add(id); upsertOther(id, p); }
      for (const id of [...others.keys()]) if (!ids.has(id)) { dropOther(others.get(id)); others.delete(id); }
    });
    watchTokens();
    db.ref('hits/' + uid).on('child_added', (snap) => { gotHit(snap.val()); snap.ref.remove().catch(() => { }); });
  } catch (e) { console.warn('Firebase failed', e); db = null; $('#online').textContent = 'Solo mode'; $('#join-online').textContent = 'Multiplayer is offline right now - you can still explore'; toast('Multiplayer offline - exploring solo'); }
}
let tokenRef = null;
function watchTokens() { // today's board only
  if (tokenRef) tokenRef.off();
  tokenRef = db.ref('tokens/' + tokenDay); tokenRef.on('value', (snap) => { for (const k of Object.keys(tokenClaims)) delete tokenClaims[k]; Object.assign(tokenClaims, snap.val() || {}); drawTokenBoard(); });
}
// at midnight the board clears and the tokens come back, even for someone still inside
setInterval(() => {
  if (today() === tokenDay) return; tokenDay = today(); myFound.clear(); save();
  for (const k of Object.keys(tokenClaims)) delete tokenClaims[k];
  if (db) watchTokens(); drawTokenBoard(); updateHud(); updateVault();
  for (const o of Object.values(tokenObjs)) o.grp.visible = gameMode;
  if (joined) toast('<b>New day</b> - the Token Board has reset');
}, 20000);
function dropOther(o) { scene.remove(o.grp); o.grp.traverse((m) => { const i = interactables.indexOf(m); if (i >= 0) interactables.splice(i, 1); }); }
// ── hitting: click or tap a player within arm's reach. The hit is written to hits/<their uid>; their own page applies the knockback.
const HIT_REACH = 3, HIT_COOLDOWN = 450, HIT_PUSH = 11, BEAN_R = 0.55; let lastHit = 0, lastFar = 0;
function hitPlayer(id) {
  const o = others.get(id); if (!o) return;
  const dx = o.grp.position.x - player.x, dz = o.grp.position.z - player.z, d = Math.hypot(dx, dz) || 1;
  if (d - BEAN_R > HIT_REACH + 0.6) { if (performance.now() - lastFar > 1600) { lastFar = performance.now(); toast(`Get closer to hit ${esc(o.data.name || 'them')}`, 1600); } return; } // same reach as the hover prompt (measured to their body, not their middle)
  const now = performance.now(); if (now - lastHit < HIT_COOLDOWN) return; lastHit = now;
  o.hitT = animT; o.kx = dx / d * HIT_PUSH; o.kz = dz / d * HIT_PUSH; o.holdUntil = performance.now() + 4000; o.holdT = o.data.t || 0; // keep them where they flew until their own page reports the new spot // on your screen they slide back right away, the same shove their own page gives them
  burst(new THREE.Vector3(o.grp.position.x - dx / d * 0.4, 1.3, o.grp.position.z - dz / d * 0.4), 0xfff0c0, 24); thwack();
  if (db) db.ref('hits/' + id).push({ from: uid, name: me.name, dx: +(dx / d).toFixed(3), dz: +(dz / d).toFixed(3), t: Date.now() }).catch(() => { });
}
function gotHit(h) {
  if (!h || Math.abs(Date.now() - (h.t || 0)) > 15000 || dead || boss.on || cine || inVault()) return; // (nobody can reach you in the boss fight) // ignore hits left over from long ago (and any while you're knocked out)
  player.kx += (h.dx || 0) * HIT_PUSH; player.kz += (h.dz || 0) * HIT_PUSH;
  // a window that's in the background (or just not the one you're using) gets its timers slowed down by the browser,
  // so there the whole slide is worked out at once and the landing spot is sent straight away; in front, you watch it slide
  if (document.hidden || !document.hasFocus()) { for (let i = 0; i < 120 && (player.kx || player.kz); i++) knockback(1 / 60); player.kx = player.kz = 0; lastSent.t = 0; netTick(performance.now()); }
  else startKnockback();
  player.shake = 1; thwack(); $('#hitfx').classList.remove('on'); void $('#hitfx').offsetWidth; $('#hitfx').classList.add('on');
  toast(`<b>${esc(h.name || 'Someone')}</b> hit you!`, 1800);
  hurtAt = performance.now(); setHp(player.hp - HIT_DMG); $('#hp').classList.remove('hurt'); void $('#hp').offsetWidth; $('#hp').classList.add('hurt');
  if (player.hp <= 0) knockOut();
}
// ── health: about 20 hits knock you out; you heal slowly (starting a few seconds after the last hit). Knocked out, the
// screen fades to black with "You Died", you disappear for everyone else, and you answer a question from the tests to respawn at the start.
const HP_MAX = 100, HIT_DMG = 5, REGEN = 1.25, REGEN_WAIT = 4000; let hurtAt = 0, dead = false, hpShown = -1;
function setHp(v) {
  player.hp = Math.max(0, Math.min(HP_MAX, v)); const r = Math.ceil(player.hp); if (r === hpShown) return; hpShown = r;
  $('#hp i').style.width = r + '%'; $('#hp b').textContent = r; $('#hp').classList.toggle('low', r <= 30);
}
animated.push((t, dt) => { if (joined && !dead && !boss.on && player.hp < HP_MAX && performance.now() - hurtAt > REGEN_WAIT) setHp(player.hp + REGEN * (dt || 0)); });
// Knocked out: the screen slowly fades to black, "You Died" fades in and out, then a question from the tests asks you
// to respawn (#death in index.html, over everything). Nothing else works meanwhile - no walking, clicking or keys.
let deathT = [];
function knockOut() {
  if (dead) return;
  if (modalOpen) closePanel(false);
  if (boss.on) endBoss('dead');
  dead = true; if (myRef) myRef.remove().catch(() => { }); // you vanish from everyone else's screen until you respawn
  player.kx = player.kz = 0; player.vx = player.vz = 0; for (const k in keys) keys[k] = false; hideBanner(); tourOff(); document.exitPointerLock?.(); showPause(false); lookHint(false);
  const d = $('#death'); d.className = 'on';
  deathT = [setTimeout(() => d.classList.add('title'), 1700), setTimeout(() => d.classList.remove('title'), 4300), setTimeout(deathAsk, 5700)];
}
function deathAsk() {
  const pool = [...Object.values(TESTS).flat(), ...TOKENS], q = pool[Math.floor(Math.random() * pool.length)], d = $('#death');
  d.querySelector('.dq').textContent = q.q; d.querySelector('.why').innerHTML = ''; d.querySelector('.dnext').hidden = true;
  const box = d.querySelector('.opts'); box.innerHTML = q.options.map((op, j) => `<button data-i="${j}"><b>${'ABCD'[j]}</b>${esc(op)}</button>`).join('');
  const btns = box.querySelectorAll('button');
  btns.forEach((b) => b.onclick = () => {
    const ok = +b.dataset.i === q.answer; btns.forEach((x) => (x.disabled = true)); b.classList.add(ok ? 'right' : 'wrong');
    if (ok) { d.querySelector('.why').innerHTML = '<b>Correct.</b> Getting back on your feet…'; setTimeout(respawn, 1100); return; }
    d.querySelector('.why').innerHTML = `<b>Not quite.</b> ${esc(q.why || 'Study the exhibits and try another one.')}`;
    const nx = d.querySelector('.dnext'); nx.hidden = false; nx.onclick = () => { d.classList.remove('ask'); setTimeout(deathAsk, 450); };
  });
  d.classList.add('ask');
}
function respawn() { // back at the very start (the Overview), full health, and visible to everyone again; the black slowly lifts
  const d = $('#death'); d.classList.remove('ask');
  setTimeout(() => {
    teleport('lobby'); setHp(HP_MAX); hurtAt = 0; dead = false; lastSent.t = 0;
    d.classList.remove('on'); lock(() => lookHint(true)); toast('<b>Back on your feet</b> · full health', 2400);
  }, 700);
}
// a quick fade to black and back, for the longer jumps (Finish on a tour, the Final Boss)
// (slow: a long fade out, a moment of black and a long fade in - into and out of the Vault)
function fadeTo(fn, slow) { const f = $('#fade'); f.style.transitionDuration = slow ? '1s' : ''; f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => requestAnimationFrame(() => f.classList.remove('on')), slow ? 450 : 0); }, slow ? 1050 : 260); }
let actx = null;
function thwack() { // a short punchy thump, made on the fly (no sound file); silent when the music is off
  if (!SND.on) return; try { actx ||= new AudioContext(); const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.14);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * SND.vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.2); } catch (e) { }
}
function upsertOther(id, p) {
  let o = others.get(id);
  if (!o || o.data.color !== p.color || o.data.hat !== p.hat || o.data.name !== p.name || !!o.data.gold !== !!p.gold) {
    if (o) dropOther(o); const grp = makeBean(p.color || COLORS[0], p.hat || 'fedora', p.name || 'Visitor', !!p.gold); patchTree(grp); scene.add(grp);
    // life-size: the bean's eyes (1.1 m as modelled) are scaled up to your eye height, so looking straight ahead meets theirs
    const u = grp.userData; u.bob.scale.setScalar(AVATAR_SCALE); u.shadow.scale.setScalar(AVATAR_SCALE); if (u.label) u.label.position.y = 1.62 * AVATAR_SCALE + 0.35;
    o = { grp, data: p, tx: p.x, tz: p.z, ry: p.ry || 0, phase: Math.random() * 6, hitT: -9 }; grp.position.set(p.x, 0, p.z); others.set(id, o);
    grp.traverse((m) => { if (m.isMesh) { m.userData.player = id; interactables.push(m); } }); // click / tap someone to hit them
  }
  if (o.holdUntil && performance.now() < o.holdUntil && (p.t || 0) <= o.holdT) { o.data = p; return; } // an old position from before the hit: don't pull them back
  o.holdUntil = 0; o.data = p; o.tx = p.x; o.tz = p.z; o.ry = p.ry || 0;
}
let lastSent = { x: 0, z: 0, ry: 0, t: 0 };
function netTick(now) {
  if (!db || !joined || !myRef || dead || kicked || boss.on || inVault()) return; // (inside the Vault you're solo) // knocked out / in the solo boss fight: off the map // knocked out: you're off the map until you respawn
  const moved = Math.hypot(player.x - lastSent.x, player.z - lastSent.z) > 0.05 || Math.abs(player.yaw - lastSent.ry) > 0.05;
  if ((moved && now - lastSent.t > 120) || now - lastSent.t > 30000) { lastSent = { x: player.x, z: player.z, ry: player.yaw, t: now };
    myRef.set({ name: me.name, color: me.color, hat: me.hat, gold: !!me.gold, x: +player.x.toFixed(2), z: +player.z.toFixed(2), ry: +player.yaw.toFixed(3), room: player.room || '', t: firebase.database.ServerValue.TIMESTAMP }); }
}
let animT = 0; // the animation clock, so a hit's wobble starts on the same clock that plays it
function animateOthers(dt, time) {
  animT = time;
  for (const o of others.values()) {
    o.grp.visible = !boss.on && !inVault(); // the boss fight and the Vault are solo
    const g = o.grp, k = 1 - Math.exp(-dt * 8), dx = o.tx - g.position.x, dz = o.tz - g.position.z, moving = Math.hypot(dx, dz) > 0.03;
    g.position.x += dx * k; g.position.z += dz * k; let dr = o.ry - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * k;
    if (o.kx || o.kz) { const f = Math.exp(-dt * 6); const nx = g.position.x + o.kx * dt, nz = g.position.z + o.kz * dt; if (!blocked(nx, g.position.z)) { g.position.x = nx; o.tx += o.kx * dt; } else o.kx = 0; if (!blocked(g.position.x, nz)) { g.position.z = nz; o.tz += o.kz * dt; } else o.kz = 0; o.kx *= f; o.kz *= f; if (Math.abs(o.kx) + Math.abs(o.kz) < 0.05) o.kx = o.kz = 0; } // knockback slide
    const { bob } = g.userData; bob.position.y = moving ? Math.abs(Math.sin(time * 9 + o.phase)) * 0.13 : Math.sin(time * 2 + o.phase) * 0.015; bob.rotation.z = moving ? Math.sin(time * 9 + o.phase) * 0.11 : 0;
    o.lean = (o.lean || 0) + ((moving ? 0.14 : 0) - (o.lean || 0)) * (1 - Math.exp(-dt * 6)); // waddle like a Fall Guys bean: bounce, rock, lean forward
    const ht = time - o.hitT; bob.rotation.x = -o.lean; if (ht >= 0 && ht < 0.7) { const j = Math.exp(-ht * 6) * Math.sin(ht * 38); bob.rotation.z += j * 0.22; bob.rotation.x += j * 0.12; } // a quick wobble when hit (no stretching)
  }
}

// ═════════════════════════ GAME MODE ═════════════════════════
function setGameMode(on, quiet) {
  gameMode = on; document.body.classList.toggle('game', on);
  for (const o of Object.values(tokenObjs)) o.grp.visible = on && !myFound.has(o.t.id);
  quizTags.forEach((t) => { t.visible = !on; }); // like the glows, gone in Game mode
  $('#tok-pill').style.display = on ? '' : 'none'; $('#kc-game').classList.toggle('on', on);
  $('#btour').hidden = on || !TOUR_ROOMS.includes(bannerRoom); drawDock(); // no guided tours in Game mode
  if (!quiet) toast(on ? (vaultOpen ? '<b>Game Mode On</b> - you\'ve already cracked the Vault, but the tokens are still out there' : '<b>Game Mode On</b> - find all 5 tokens to open <b>the Vault</b> in the Overview!') : 'Game Mode Off', on ? 4200 : 3200);
}
function openTokenQuestion(t) {
  const o = tokenObjs[t.id];
  if (Date.now() < o.lockUntil) { toast(`Study ${ROOMS[t.room].num}'s exhibits - try again in ${Math.ceil((o.lockUntil - Date.now()) / 1000)}s`); return; }
  openPanel(`<div class="tq-head"><div class="coin-sm">20</div><div><span class="kind">${esc(ROOMS[t.room].num)} · Game mode token</span><h2>${esc(t.name)}</h2></div></div>
    <div class="check"><p>${esc(t.q)}</p><div class="opts">${t.options.map((op, i) => `<button data-i="${i}"><b>${'ABCD'[i]}</b>${esc(op)}</button>`).join('')}</div><div class="why"></div></div>
    <div class="m-bar"><span class="hint">Right answer collects it · wrong: wait 10 s</span><span class="hint">${closeHint()}</span></div>`, 'quiz token');
  $('#panel').querySelectorAll('.opts button').forEach((b) => b.onclick = () => {
    const ok = +b.dataset.i === t.answer;
    $('#panel').querySelectorAll('.opts button').forEach((x) => (x.disabled = true));
    if (ok) { b.classList.add('right'); $('#panel .why').innerHTML = '<b>Correct!</b> Collecting…'; setTimeout(() => { closePanel(true); claimToken(t); }, 700); }
    else { b.classList.add('wrong'); o.lockUntil = Date.now() + 10000; $('#panel .why').innerHTML = `<b>Not quite.</b> Look around ${esc(ROOMS[t.room].num)} for the answer - you can try again in 10 seconds.`; }
  });
}
async function claimToken(t) {
  if (myFound.has(t.id)) return; myFound.add(t.id); save(); tokenObjs[t.id].grp.visible = false; burst(tokenObjs[t.id].grp.position);
  if (db) { db.ref('tokens/' + tokenDay + '/' + t.id).transaction((cur) => (cur ? undefined : { name: me.name, uid, at: Date.now() })).catch((e) => console.warn('token claim failed', e)); db.ref('finds/' + tokenDay + '/' + t.id + '/' + uid).set({ name: me.name, at: Date.now() }).catch(() => { }); }
  else if (!tokenClaims[t.id]) { tokenClaims[t.id] = { name: me.name, at: Date.now() }; try { localStorage.setItem('rs_claims3', JSON.stringify({ day: tokenDay, claims: tokenClaims })); } catch (e) { } drawTokenBoard(); }
  const el = $('#tokencard'), n = myFound.size, left = TOKENS.length - n; el.querySelector('h2').textContent = t.name;
  el.querySelector('p').innerHTML = vaultOpen ? `Token ${n} of ${TOKENS.length}. You've already cracked the Vault.` : left ? `Token <b>${n} of ${TOKENS.length}</b>. ${left} more to open <b>the Vault</b>.` : `Token <b>${n} of ${TOKENS.length}</b>. That's all of them…`;
  el.classList.add('show'); setTimeout(() => el.classList.remove('show'), left || vaultOpen ? 4200 : 1800); updateHud(); updateVault();
  if (!left && !vaultOpen) setTimeout(vaultUnlock, 1600);
}

// ═════════════════════════ UI ═════════════════════════
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function toast(msg, ms = 3200) { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg; $('#toasts').appendChild(el); setTimeout(() => el.classList.add('out'), ms); setTimeout(() => el.remove(), ms + 600); }
function updateHud() {
  $('#tok-count').textContent = `${myFound.size}/${TOKENS.length}`;
  const real = EXHIBITS.filter((e) => !e.station && !['lobby', 'speak'].includes(e.room));
  $('#seen-count').textContent = `${real.filter((e) => seenExhibits.has(e.id)).length}/${real.length}`;
}
// ── the dock at the bottom middle: key cards (G game mode, Space tour guide in a tour room), the health bar and the
// 8-box inventory, which becomes the Final Boss button once every item is found
function drawDock() {
  const all = myItems.size === ITEMS.length, inv = $('#inv');
  inv.classList.toggle('complete', all);
  $('#inv .slots').innerHTML = ITEMS.map((it, i) => `<div class="slot ${myItems.has(it.id) ? 'got' : ''}${boss.on && i === boss.throws % ITEMS.length ? ' ammo' : ''}" data-id="${it.id}" title="${myItems.has(it.id) ? esc(it.name) + ' · ' + esc(ROOMS[it.room].short) : 'Not found yet'}">${itemIcons[it.id] ? `<img src="${itemIcons[it.id]}" alt="">` : ''}</div>`).join('');
  $('#inv .invtip').innerHTML = `<b>${myItems.size} of ${ITEMS.length} found.</b> One item is hidden in every room, from the Overview to both secret rooms. Find all ${ITEMS.length} to unlock the <b>Final Boss</b>.`;
  $('#boss span').textContent = bossWon ? 'Final Boss · beaten' : 'Final Boss';
  $('#kc-tour').hidden = gameMode || !TOUR_ROOMS.includes(player.room);
}
function collectItem(it) {
  if (myItems.has(it.id)) return; myItems.add(it.id); save();
  const o = itemObjs[it.id]; o.grp.visible = false; burst(o.grp.position.clone(), 0xffd27a, 50); chime();
  const el = $('#itemcard'); el.querySelector('img').src = itemIcons[it.id] || ''; el.querySelector('small').textContent = `ITEM FOUND · ${myItems.size} OF ${ITEMS.length}`;
  el.querySelector('h2').textContent = it.name; el.querySelector('p').textContent = it.line;
  el.classList.add('show'); clearTimeout(collectItem.t); collectItem.t = setTimeout(() => el.classList.remove('show'), 4600);
  drawDock(); $(`#inv .slot[data-id="${it.id}"]`)?.classList.add('pop');
  if (myItems.size === ITEMS.length) setTimeout(() => toast(`<b>All ${ITEMS.length} items found!</b> The Final Boss is unlocked: press <b>F</b> or click it at the bottom of the screen.`, 6500), 4700);
}
function chime() { // two bright notes for a find, made on the fly; silent when the music is off
  if (!SND.on) return; try { actx ||= new AudioContext(); const t0 = actx.currentTime;
    [[784, 0], [1175, 0.09]].forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(), t = t0 + d; o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * SND.vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.55); }); } catch (e) { }
}
$('#kc-game .kmain').addEventListener('click', () => joined && !modalOpen && setGameMode(!gameMode));
$('#kc-info').addEventListener('click', (e) => { e.stopPropagation(); $('#kc-game').classList.toggle('info'); }); // I (or this button): what Game mode is
addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#kc-game')) $('#kc-game').classList.remove('info'); }, true);
$('#kc-tour').addEventListener('click', () => startTour());
$('#boss').addEventListener('click', () => startBoss());
$('#inv').addEventListener('click', () => { if (!$('#inv').classList.contains('complete')) { $('#inv').classList.add('peek'); clearTimeout(drawDock.t); drawDock.t = setTimeout(() => $('#inv').classList.remove('peek'), 4000); } });

// ── the Final Boss: BIG AL (Al Capone, Prohibition's most famous gangster; always written in capitals so "Al" never reads
// as "AI") - a HUGE black bean, the same bean as every player, in his own sealed room, Big Al's Warehouse (`arena` in
// ROOMS: no doors, reached only through the Final Boss button). A solo fight: other players are hidden and you vanish
// from their map until you come out. No questions - a straight fight.
//   · You: click (tap) to throw your 8 items at him, one after another. No slow healing - grab the glowing hearts he drops.
//   · Him: six moves, each announced by a big call-out in the middle of the screen, a tell on his body and tall glowing
//     beams / lanes / lines where it will land (and arrows at the screen's edge for anything coming from off-screen):
//     Bottle Toss · Charge (slam him into a wall and he's dazed: double damage) · Glass Spikes · Tommy Gun · Goons · Bottle Rain.
//   · The lower his health, the faster and more often he attacks, the more he throws, the shorter his wind-ups.
// Knocked out: the usual death screen. Beat him: he topples, a win card, then back to the Final Room.
const BOSS = { name: 'BIG AL', hp: 200, hit: 4, scale: 4.2 };
// his shield: every charge that never stuck. One per hit (10 to crack it), in order; the one that finally stuck comes as he falls ("TAX FRAUD?!")
const CHARGES = [['Bootlegging', 'Chicago, 1920s'], ['Running speakeasies', 'Chicago, 1920s'], ['Bribing the police', 'Chicago, 1920s'], ['Racketeering', 'The Outfit'], ['Illegal gambling', 'Cicero, Illinois'],
  ["St. Valentine's Day Massacre", 'Suspected, 1929'], ['Concealed weapon', 'Jailed, 1929'], ['Public Enemy No. 1', 'Chicago Crime Commission, 1930'], ['Contempt of court', 'Convicted, 1931'], ['5,000 Prohibition violations', 'Indicted, 1931']];
const ATTACKS = {
  bottles: { name: 'BOTTLE TOSS', sub: 'Watch the red beams - get out from under them', tint: 0x7a4a00, from: 0 },
  spikes: { name: 'GLASS SPIKES', sub: 'Stay off the glowing lines', tint: 0x8a3a00, from: 0 },
  tommy: { name: 'TOMMY GUN', sub: 'Dodge sideways through the gaps', tint: 0x5a0000, from: 0 },
  charge: { name: 'CHARGE!', sub: 'Get out of the red lane - make him hit a wall', tint: 0x9a0a00, from: 0.3 },
  goons: { name: 'GOONS!', sub: 'One hit pops a goon - don\'t let them touch you', tint: 0x202060, from: 0.3 },
  rain: { name: 'BOTTLE RAIN', sub: 'Find a spot with no beam', tint: 0x7a4a00, from: 0.6 },
};
const boss = { on: false, grp: null, body: null, hp: 0, t: 0, state: 'walk', st: 0, atk: null, last: '', cool: 0, wander: null, hitT: -9, fall: 0, throws: 0, shots: [], haz: [], timers: [], ammo: [], lastThrow: 0, heartT: 0, back: false, lane: null };
const BR = () => 0.42 * BOSS.scale; // his body's radius on the floor
const arenaBox = () => { const r = ROOMS.arena; return { x0: r.x0 * T, x1: (r.x1 + 1) * T, z0: r.y0 * T, z1: (r.y1 + 1) * T }; };
const rage = () => 1 - boss.hp / BOSS.hp; // 0 at full health → 1 near the end: everything gets faster and busier
function startBoss() {
  if (!joined || dead || myItems.size < ITEMS.length) return;
  if (modalOpen) { boss.back = false; closePanel(false); }
  if (boss.on) endBoss('restart');
  fadeTo(() => { teleport('arena'); player.room = 'arena'; roomBanner('arena'); spawnBoss(); lock(() => lookHint(true)); });
}
// shared looks for the fight: glowing bottles, red warning beams + rings, spike / lane strips, bullets, stars, hearts
const BM = {};
function bossMeshes() {
  if (BM.bottle) return;
  const add = (c, o = 0.6) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.userData.noSepia = true; return m; };
  const glass = new THREE.MeshStandardMaterial({ color: 0x6a3a10, roughness: 0.15, emissive: 0xff8a20, emissiveIntensity: 0.6 }), label = new THREE.MeshStandardMaterial({ color: 0xf0e2c0, emissive: 0x3a2a10 });
  BM.bottle = new THREE.Group(); BM.bottle.add(meshOf([cylY(0.11, 0.36, 0, 0, 0, 14), cylY(0.04, 0.16, 0, 0.25, 0, 10, 0.06)], glass), meshOf([cylY(0.113, 0.14, 0, -0.02, 0, 14)], label));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.washTex, color: 0xffa040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(1.3); BM.bottle.add(glow);
  BM.bottle.scale.setScalar(2.2);
  BM.red = add(0xff3a24, 0.55); BM.orange = add(0xff8a1a, 0.55); BM.lane = add(0xff2a10, 0.35);
  BM.ringGeo = new THREE.RingGeometry(1.25, 1.65, 40).rotateX(-Math.PI / 2);
  BM.beamGeo = new THREE.CylinderGeometry(0.35, 0.6, 9, 16, 1, true).translate(0, 4.5, 0);
  BM.spike = new THREE.MeshStandardMaterial({ color: 0xbfe8d8, roughness: 0.05, metalness: 0.2, emissive: 0x2a6a5a, transparent: true, opacity: 0.9 });
  BM.spikeGeo = new THREE.ConeGeometry(0.28, 1.5, 6).translate(0, 0.75, 0);
  BM.bullet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), add(0xffc040, 1)); BM.bullet.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: M.washTex, color: 0xff9a30, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  const sc = mkCanvas(64, 64), sg = sc.getContext('2d'); sg.fillStyle = '#ffe27a'; sg.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 12 : 30; sg.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } sg.fill();
  BM.star = new THREE.SpriteMaterial({ map: canvasTex(sc), transparent: true, depthWrite: false });
  const hc = mkCanvas(64, 64), hg = hc.getContext('2d'); hg.fillStyle = '#ff5a5a'; hg.beginPath(); hg.moveTo(32, 56); hg.bezierCurveTo(4, 36, 6, 8, 32, 20); hg.bezierCurveTo(58, 8, 60, 36, 32, 56); hg.fill();
  BM.heart = new THREE.SpriteMaterial({ map: canvasTex(hc), transparent: true, depthWrite: false }); BM.heart.userData.noSepia = true;
  BM.gun = new THREE.Group(); BM.gun.add(meshOf([box(0.09, 0.09, 0.7, 0, 0, -0.35), cylZ(0.11, 0.08, 0, -0.08, -0.15, 16), box(0.06, 0.14, 0.08, 0, -0.1, 0.02)], new THREE.MeshStandardMaterial({ color: 0x18181a, metalness: 0.7, roughness: 0.35 })));
}
function spawnBoss() {
  bossMeshes();
  const a = arenaBox(), S = BOSS.scale, grp = makeBean('#1c1c20', 'fedora', BOSS.name), u = grp.userData;
  u.bob.children.filter((c) => c.geometry?.type === 'CircleGeometry').forEach((c) => u.bob.remove(c)); // no blush
  const brow = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.6 }); // angry brows
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), brow); b.position.set(sx * 0.12, 1.2, -0.33); b.rotation.z = sx * 0.4; u.bob.add(b); }
  u.label.scale.set(1.2, 0.3, 1);
  const stars = new THREE.Group(); stars.position.y = 1.75; stars.visible = false; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(BM.star); s.scale.setScalar(0.16); s.position.set(Math.cos(i * Math.PI / 2) * 0.3, 0, Math.sin(i * Math.PI / 2) * 0.3); stars.add(s); } grp.add(stars); u.stars = stars;
  const gun = BM.gun.clone(); gun.position.set(0.25, 0.8, -0.4); gun.visible = false; u.bob.add(gun); u.gun = gun;
  // the shield: a glowing gold shell (bright at its rim, see-through in the middle) round his whole body
  const shM = new THREE.ShaderMaterial({ uniforms: { uA: { value: 1 }, uHit: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uA; uniform float uHit; varying vec3 vN; varying vec3 vV; void main() { float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (pow(r, 2.2) * 0.9 + 0.06 + uHit * 0.35) * uA; gl_FragColor = vec4(vec3(1.0, 0.82, 0.42) * a, a); }' });
  shM.userData.noSepia = true;
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), shM); shield.scale.set(0.62, 1.12, 0.62); shield.position.y = 0.98; grp.add(shield); u.shield = shield;
  grp.scale.setScalar(S); grp.position.set(a.x1 - 9, 0, (a.z0 + a.z1) / 2); patchTree(grp);
  grp.traverse((o) => { if (o.material && 'envMapIntensity' in o.material) { o.material.envMapIntensity *= 0.36; o.material.dithering = true; } }); // the same dimmed reflections as the rest of the museum
  scene.add(grp);
  Object.assign(boss, { on: true, grp, body: u.body, hp: BOSS.hp, shield: CHARGES.length, t: 0, state: 'walk', st: 0, atk: null, last: '', cool: 3, wander: null, hitT: -9, fall: 0, throws: 0, lastThrow: 0, heartT: 18, back: false });
  if (!boss.ammo.length) boss.ammo = ITEMS.map((it) => { const m = ITEM_MODELS[it.model](); patchTree(m); return m; });
  document.body.classList.add('fighting'); bossBar(); drawDock();
  if (myRef) myRef.remove().catch(() => { }); // a solo fight: you're off everyone's map until you come out
  for (const o of others.values()) o.grp.visible = false;
  toast(`<b>${BOSS.name}</b> · shielded by every charge that never stuck · ${CHARGES.length} hits to crack it`, 4500);
}
function bossBar() {
  const sh = boss.on && boss.shield > 0; $('#bossbar').classList.toggle('shielded', sh);
  $('#bossbar small').innerHTML = sh ? `<b>Shield</b> · ${boss.shield} of ${CHARGES.length} charges left` : boss.state === 'stunned' ? '<b>Dazed!</b> Double damage - throw everything' : `${TOUCH ? 'Tap' : 'Click'} to throw · watch for the call-outs`;
  $('#bossbar i').style.width = (sh ? boss.shield / CHARGES.length * 100 : Math.max(0, boss.hp / BOSS.hp * 100)) + '%'; $('#bossbar').classList.toggle('on', boss.on); $('#bossbar').classList.toggle('enraged', boss.on && rage() > 0.6);
}
// the big call-out in the middle of the screen while he winds up a move
function callout(atk) { const c = $('#atkcall'); if (!atk) { c.classList.remove('on'); return; } c.querySelector('b').textContent = atk.name; c.querySelector('span').textContent = atk.sub; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
// things scheduled on the fight's own clock (so pausing pauses them, and they're dropped when the fight ends)
function later(sec, fn) { boss.timers.push({ t: sec, fn }); }
function clearHazards() { boss.timers = []; for (const h of boss.haz) h.objs.forEach((o) => scene.remove(o)); boss.haz = []; for (const s of boss.shots) scene.remove(s.m); boss.shots = []; if (boss.lane) { scene.remove(boss.lane); boss.lane = null; } }
function endBoss(how) {
  if (!boss.on) return; boss.on = false; clearHazards(); callout(null); pinsHide();
  scene.remove(boss.grp); document.body.classList.remove('fighting'); bossBar(); drawDock(); lastSent.t = 0;
  for (const o of others.values()) o.grp.visible = true;
  if (how === 'dead') setTimeout(() => toast(`<b>${BOSS.name} wins this round.</b> Press <b>F</b> to take him on again.`, 3600), 8000);
}
function leaveBoss() { if (!boss.on || dead) return; if (modalOpen) closePanel(false); endBoss('left'); fadeTo(() => { teleport('ref'); lastSent.t = 0; }); showPause(false); lock(() => lookHint(true)); }
// throw the next item from your inventory (they take turns) along the crosshair - or toward the tapped spot on touch
const throwV = new THREE.Vector2();
const THROW_GAP = 650; // ms between throws: no spamming him
function throwItem(sx, sy) {
  if (!boss.on || boss.fall || dead || modalOpen) return;
  const now = performance.now(); if (now - boss.lastThrow < THROW_GAP) return; boss.lastThrow = now;
  ray.setFromCamera(sx == null ? CENTER : throwV.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), camera);
  const d = ray.ray.direction.clone(), k = boss.throws++ % ITEMS.length, m = boss.ammo[k].clone();
  m.position.copy(camera.position).addScaledVector(d, 0.7); m.position.y -= 0.25; m.scale.setScalar(0.8); scene.add(m);
  boss.shots.push({ m, v: d.multiplyScalar(24).add(new THREE.Vector3(0, 2.2, 0)), life: 2.5, spin: 8 + Math.random() * 6 });
  drawDock();
}
function bossHit(at) {
  if (boss.shield > 0) {
    const [t, sub] = CHARGES[CHARGES.length - boss.shield]; boss.shield--; boss.hitT = animT; thwack(); stamp(at, t, sub);
    const sm = boss.grp.userData.shield.material; sm.uniforms.uHit.value = 1;
    if (!boss.shield) { burst(boss.grp.position.clone().add(new THREE.Vector3(0, 4, 0)), 0xffe2a0, 160); sfx('glass'); player.shake = Math.max(player.shake, 0.6); boss.grp.userData.shield.visible = false; toast('<b>Shield cracked!</b> Now hit <b>him</b>', 2600); }
    else burst(at, 0xffe2a0, 16);
    $('#bossbar').classList.remove('hurt'); void $('#bossbar').offsetWidth; $('#bossbar').classList.add('hurt'); bossBar(); return;
  }
  const dmg = BOSS.hit * (boss.state === 'stunned' ? 2 : 1) * (1 - 0.25 * rage()); // a little tougher the closer he gets to the end
  boss.hp -= dmg; boss.hitT = animT; burst(at, boss.state === 'stunned' ? 0xffe27a : 0xffd27a, boss.state === 'stunned' ? 40 : 24); thwack();
  $('#bossbar').classList.remove('hurt'); void $('#bossbar').offsetWidth; $('#bossbar').classList.add('hurt');
  if (boss.hp <= 0) { boss.hp = 0; boss.fall = 0.001; boss.atk = null; clearHazards(); callout(null); pinsHide(); }
  bossBar();
}
// a charge stamped in the air where your throw hit his shield, like a rubber stamp; it floats up and fades
function stamp(at, text, sub) {
  const v = at.clone().project(camera); if (v.z > 1) return;
  const el = document.createElement('div'); el.className = 'charge'; el.innerHTML = `<b>${esc(text)}</b><small>${esc(sub)}</small>`;
  el.style.left = Math.min(innerWidth - 120, Math.max(120, (v.x + 1) / 2 * innerWidth)) + 'px'; el.style.top = Math.min(innerHeight - 140, Math.max(130, (1 - v.y) / 2 * innerHeight)) + 'px';
  el.style.setProperty('--r', ((Math.random() - 0.5) * 14).toFixed(1) + 'deg'); document.body.appendChild(el); setTimeout(() => el.remove(), 1900);
}
function hurtPlayer(n, msg) {
  if (dead) return; hurtAt = performance.now(); setHp(player.hp - n); player.shake = 1; thwack();
  $('#hitfx').classList.remove('on'); void $('#hitfx').offsetWidth; $('#hitfx').classList.add('on'); $('#hp').classList.remove('hurt'); void $('#hp').offsetWidth; $('#hp').classList.add('hurt');
  if (msg) toast(msg, 1400);
  if (player.hp <= 0) knockOut();
}
// a warning marker: a tall glowing beam + a ring on the floor (seen from anywhere, not just looking down)
function marker(x, z, mat = BM.red) { const g = new THREE.Group(); g.position.set(x, 0.04, z); g.add(new THREE.Mesh(BM.ringGeo, mat), new THREE.Mesh(BM.beamGeo, mat)); scene.add(g); return g; }
// a flat glowing strip on the floor from (x, z) along angle a: a charge lane or a spike line
function strip(x, z, a, len, w, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, len).translate(0, 0.04, -len / 2), mat); m.position.set(x, 0, z); m.rotation.y = a; scene.add(m); return m; }
const inStrip = (px, pz, x, z, a, len, w) => { const dx = px - x, dz = pz - z, f = -(dx * Math.sin(a) + dz * Math.cos(a)), s = dx * Math.cos(a) - dz * Math.sin(a); return f > -w / 2 && f < len && Math.abs(s) < w / 2; };
// the bottle flight shared by Bottle Toss and Bottle Rain: an arc (or a straight drop) to a marked spot
function bottleTo(fx, fy, fz, tx, tz, T, arc) {
  const m = BM.bottle.clone(); m.position.set(fx, fy, fz); scene.add(m); const mk = marker(tx, tz); let t = 0;
  boss.haz.push({ objs: [m, mk], pin: m, near: () => Math.hypot(player.x - tx, player.z - tz) < 6, update(dt, time) {
    t += dt; const k = Math.min(1, t / T);
    m.position.set(fx + (tx - fx) * k, fy * (1 - k) + Math.sin(k * Math.PI) * arc + (arc ? 0 : 0), fz + (tz - fz) * k); m.rotation.z += dt * 7; m.rotation.x += dt * 3;
    mk.children.forEach((c) => (c.material.opacity = 0.35 + Math.sin(time * 14) * 0.2 + k * 0.3));
    if (k < 1) return true;
    burst(new THREE.Vector3(tx, 0.4, tz), 0xffa040, 40); sfx('glass');
    if (Math.hypot(player.x - tx, player.z - tz) < 1.8) hurtPlayer(12, 'A bottle got you!');
    return false;
  } });
}
// ── his six moves: each starts with a tell (call-out, body glow, warning shapes) then the hit
function startAttack() {
  const f = rage(), pool = Object.keys(ATTACKS).filter((k) => f >= ATTACKS[k].from && k !== boss.last);
  const kind = pool[Math.floor(Math.random() * pool.length)], atk = { kind, ...ATTACKS[kind], t: 0, tell: 2.1 - 0.6 * f, done: false };
  boss.atk = atk; boss.last = kind; boss.state = 'tell'; callout(atk); sfx('stomp');
  const a = arenaBox(), g = boss.grp;
  if (kind === 'charge') { boss.lane = strip(g.position.x, g.position.z, 0, 40, BR() * 2, BM.lane); }
  if (kind === 'spikes') { // lines out from him: a cross, then an X as well when he's angry
    const n = f > 0.5 ? 8 : 4, a0 = Math.random() * Math.PI; atk.lines = [];
    for (let i = 0; i < n; i++) { const ang = a0 + i * Math.PI * 2 / n; atk.lines.push({ x: g.position.x, z: g.position.z, a: ang, m: strip(g.position.x, g.position.z, ang, 34, 1.7, BM.orange) }); }
  }
  if (kind === 'rain') { atk.spots = []; const n = Math.round(9 + 9 * f); atk.spots.push([player.x, player.z]); for (let i = 1; i < n; i++) atk.spots.push([a.x0 + 2 + Math.random() * (a.x1 - a.x0 - 4), a.z0 + 2 + Math.random() * (a.z1 - a.z0 - 4)]); atk.marks = atk.spots.map(([x, z]) => marker(x, z)); }
  if (kind === 'tommy') boss.grp.userData.gun.visible = true;
}
function doAttack(atk) {
  const f = rage(), g = boss.grp, S = BOSS.scale, from = () => g.position.clone().add(new THREE.Vector3(0, 1.4 * S, 0));
  if (atk.kind === 'bottles') { // 2-4 bottles, one after another, aimed where you're heading
    const n = 2 + Math.round(2 * f);
    for (let i = 0; i < n; i++) later(i * (0.6 - 0.12 * f), () => { const T2 = 2.4 - 0.4 * f, a = arenaBox(), p = from();
      const tx = THREE.MathUtils.clamp(player.x + player.vx * T2 * 0.6 + (i ? (Math.random() - 0.5) * 3 : 0), a.x0 + 1, a.x1 - 1), tz = THREE.MathUtils.clamp(player.z + player.vz * T2 * 0.6 + (i ? (Math.random() - 0.5) * 3 : 0), a.z0 + 1, a.z1 - 1);
      bottleTo(p.x, p.y, p.z, tx, tz, T2, 7); });
    return 0.6;
  }
  if (atk.kind === 'rain') { atk.marks.forEach((mk) => scene.remove(mk)); atk.spots.forEach(([x, z], i) => bottleTo(x, WH - 0.5, z, x, z, 0.9 + i * 0.03, 0)); return 1; }
  if (atk.kind === 'spikes') { // the spikes burst up along the lines for a moment
    const objs = [], lines = atk.lines; let t = 0;
    for (const L of lines) { scene.remove(L.m); for (let d = 1; d < 34; d += 1.1) { const x = L.x - Math.sin(L.a) * d, z = L.z - Math.cos(L.a) * d; if (!walkable(Math.floor(x / T), Math.floor(z / T)) || roomGrid[Math.floor(z / T)]?.[Math.floor(x / T)] !== 'arena') break; const s = new THREE.Mesh(BM.spikeGeo, BM.spike); s.position.set(x, -1.5, z); scene.add(s); objs.push(s); } }
    sfx('glass'); player.shake = Math.max(player.shake, 0.4); let hit = false;
    boss.haz.push({ objs, update(dt) { t += dt; const up = t < 0.15 ? t / 0.15 : t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.3); objs.forEach((s) => (s.position.y = -1.5 + 1.5 * up));
      if (!hit && t < 0.9 && lines.some((L) => inStrip(player.x, player.z, L.x, L.z, L.a, 34, 1.7))) { hit = true; hurtPlayer(16, 'Glass spikes!'); }
      return t < 1.2; } });
    return 0.8;
  }
  if (atk.kind === 'tommy') { // fans of glowing bullets, aimed at you, a different gap pattern each wave
    const waves = 2 + Math.round(2 * f), sp = 6 + 3 * f;
    for (let w = 0; w < waves; w++) later(w * (0.7 - 0.15 * f), () => { const p = g.position, base = Math.atan2(player.x - p.x, player.z - p.z), n = 7, spread = 1.3;
      for (let i = 0; i < n; i++) { const ang = base + (i / (n - 1) - 0.5) * spread + (w % 2 ? spread / (n - 1) / 2 : 0), b = BM.bullet.clone(); b.position.set(p.x + Math.sin(ang) * BR(), 1.2, p.z + Math.cos(ang) * BR()); scene.add(b); let life = 4;
        boss.haz.push({ objs: [b], update(dt) { life -= dt; b.position.x += Math.sin(ang) * sp * dt; b.position.z += Math.cos(ang) * sp * dt;
          if (Math.hypot(player.x - b.position.x, player.z - b.position.z) < 0.6) { hurtPlayer(8, 'Shot!'); return false; }
          return life > 0 && walkable(Math.floor(b.position.x / T), Math.floor(b.position.z / T)); } }); }
      sfx('clink'); });
    later(waves * (0.7 - 0.15 * f) + 0.2, () => { boss.grp.userData.gun.visible = false; });
    return 0.4 + waves * 0.7;
  }
  if (atk.kind === 'goons') { // small black beans that chase you; one thrown item pops one
    const n = 2 + Math.round(2 * f), a = arenaBox();
    for (let i = 0; i < n; i++) {
      const gx = i % 2 ? a.x0 + 2 : a.x1 - 2, gz = a.z0 + 2 + Math.random() * (a.z1 - a.z0 - 4), goon = makeBean('#141416', 'fedora', '');
      goon.userData.bob.children.filter((c) => c.geometry?.type === 'CircleGeometry').forEach((c) => goon.userData.bob.remove(c)); goon.scale.setScalar(0.9); goon.position.set(gx, 0, gz); patchTree(goon); scene.add(goon);
      let life = 15; const spd = 2.6 + 1.4 * f, h = { objs: [goon], goon, pin: goon, near: () => true, update(dt, time) {
        life -= dt; const dx = player.x - goon.position.x, dz = player.z - goon.position.z, d = Math.hypot(dx, dz) || 1;
        goon.position.x += dx / d * spd * dt; goon.position.z += dz / d * spd * dt; goon.rotation.y = Math.atan2(-dx, -dz);
        goon.userData.bob.position.y = Math.abs(Math.sin(time * 10 + gz)) * 0.12; goon.userData.bob.rotation.z = Math.sin(time * 10 + gz) * 0.12;
        if (h.popped) { burst(goon.position.clone().add(new THREE.Vector3(0, 1, 0)), 0xddddff, 30); return false; }
        if (d < 0.75) { hurtPlayer(10, 'A goon got you!'); burst(goon.position.clone().add(new THREE.Vector3(0, 1, 0)), 0xddddff, 30); return false; }
        return life > 0; } };
      boss.haz.push(h);
    }
    return 0.6;
  }
  if (atk.kind === 'charge') { // the rush itself runs in the main loop (state 'charge')
    const dx = player.x - g.position.x, dz = player.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    boss.state = 'charge'; atk.dir = { x: dx / d, z: dz / d }; atk.left = 40; atk.hit = false; atk.speed = 13 + 6 * f; return 0;
  }
  return 0.5;
}
// health hearts: one now and then somewhere in the room; walk into it for +20
function dropHeart() {
  const a = arenaBox(), x = a.x0 + 3 + Math.random() * (a.x1 - a.x0 - 6), z = a.z0 + 3 + Math.random() * (a.z1 - a.z0 - 6), s = new THREE.Sprite(BM.heart); s.scale.setScalar(0.9); s.position.set(x, 1.1, z); scene.add(s);
  const halo = new THREE.Sprite(M.itemHalo); halo.scale.setScalar(1.8); halo.position.copy(s.position); scene.add(halo); let life = 14;
  boss.haz.push({ heart: true, objs: [s, halo], update(dt, time) { life -= dt; s.position.y = 1.1 + Math.sin(time * 3) * 0.12;
    if (Math.hypot(player.x - x, player.z - z) < 1.3) { setHp(player.hp + 20); chime(); toast('<b>+20 health</b>', 1200); return false; } return life > 0; } });
}
// arrows at the screen's edge for bottles / goons heading your way that you can't see
const pinV = new THREE.Vector3(), pinEls = [];
function pinsHide() { pinEls.forEach((e) => (e.style.display = 'none')); }
function updatePins() {
  let n = 0; const W = innerWidth, H = innerHeight;
  for (const h of boss.haz) {
    if (!h.pin || !h.near?.()) continue;
    pinV.copy(h.pin.position).project(camera); const behind = pinV.z > 1, on = !behind && Math.abs(pinV.x) < 0.95 && Math.abs(pinV.y) < 0.95; if (on) continue;
    let x = pinV.x, y = pinV.y; if (behind) { x = -x; y = -y; } const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m;
    const el = pinEls[n] || (pinEls[n] = Object.assign(document.createElement('div'), { className: 'tpin' })); if (!el.parentNode) $('#hud').appendChild(el);
    el.style.display = 'block'; el.style.left = ((x * 0.46 + 0.5) * W) + 'px'; el.style.top = ((-y * 0.42 + 0.5) * H) + 'px'; el.style.transform = `translate(-50%,-50%) rotate(${Math.atan2(-y, x)}rad)`; n++;
    if (n >= 8) break;
  }
  for (let i = n; i < pinEls.length; i++) pinEls[i].style.display = 'none';
}
// a little synthesized sound for the fight: glass breaking, a gun clatter, a stomp; silent when the music is off
function sfx(kind) {
  if (!SND.on) return; try {
    actx ||= new AudioContext(); const t = actx.currentTime, g = actx.createGain(); g.connect(actx.destination);
    if (kind === 'glass') { const len = 0.35, b = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = actx.createBufferSource(), f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; s.buffer = b; s.connect(f).connect(g); g.gain.value = 0.3 * SND.vol; s.start(t); return; }
    const o = actx.createOscillator(); o.connect(g);
    if (kind === 'clink') { o.type = 'square'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.08); }
    else { o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((kind === 'clink' ? 0.12 : 0.6) * SND.vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.start(t); o.stop(t + 0.32);
  } catch (e) { }
}
const _tb = new THREE.Vector3();
function taxBubble(g, S) {
  const b = $('#taxbub'); if (boss.fall > 2.7) { b.classList.remove('on'); return; }
  if (!b.classList.contains('on')) b.classList.add('on');
  _tb.set(g.position.x, 1.5 * S, g.position.z).project(camera); // by his head as he goes over, kept clear of his health bar
  b.style.left = Math.min(innerWidth - 260, Math.max(20, (_tb.x + 1) / 2 * innerWidth)).toFixed(0) + 'px'; b.style.top = Math.min(innerHeight * 0.75, Math.max(150, (1 - _tb.y) / 2 * innerHeight)).toFixed(0) + 'px'; b.style.visibility = _tb.z < 1 ? '' : 'hidden';
}
function bossWin() {
  bossWon = true; save(); endBoss('won'); setHp(HP_MAX); boss.back = true;
  openPanel(`<div class="m-top center"><span class="kind">The Final Boss</span></div><div class="trophy">🏆</div>
    <h2 class="center">You took down ${BOSS.name}!</h2>
    <p class="lead center">Al Capone got rich selling illegal liquor during Prohibition, and for years nothing stuck to him. In 1931 his own account books helped convict him - of tax evasion.</p>
    <div class="qact"><button type="button" class="btn qhome">Take me home</button></div>
    <div class="m-bar"><span class="hint">${closeHint()} · back to the Final Room</span></div>`, 'quiz boss');
  $('#panel .qhome').onclick = () => { boss.back = false; closePanel(true); fadeTo(() => { teleport('lobby'); lastSent.t = 0; }); }; // back to the start (the Overview)
  toast('<b>Final Boss beaten!</b> You know your Roaring Twenties.', 4000);
}
animated.push((time, dt) => {
  if (!boss.on || !dt) return;
  const g = boss.grp, S = BOSS.scale, u = g.userData, a = arenaBox(), R = BR(), f = rage();
  if (!dead && player.room !== 'arena') { endBoss('left'); return; }
  const paused = modalOpen || $('#pause').classList.contains('show');
  if (paused) return;
  // your thrown items: fly, spin, fall; a hit on his body (or a goon) counts
  for (let i = boss.shots.length - 1; i >= 0; i--) {
    const s = boss.shots[i]; s.v.y -= 9.8 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.spin * dt; s.m.rotation.y += s.spin * 0.7 * dt; s.life -= dt;
    const p = s.m.position, hit = !boss.fall && Math.hypot(p.x - g.position.x, p.z - g.position.z) < 0.45 * S && p.y < 1.75 * S;
    const goon = boss.haz.find((h) => h.goon && !h.popped && Math.hypot(p.x - h.goon.position.x, p.z - h.goon.position.z) < 0.7 && p.y < 2);
    if (goon) goon.popped = true;
    if (hit || goon || s.life <= 0 || p.y < 0.05 || !walkable(Math.floor(p.x / T), Math.floor(p.z / T))) { scene.remove(s.m); boss.shots.splice(i, 1); if (hit) bossHit(p.clone()); else if (goon) thwack(); }
  }
  { const sh = u.shield; if (sh?.visible) { const m = sh.material.uniforms; m.uHit.value = Math.max(0, m.uHit.value - dt * 3); m.uA.value = 0.55 + 0.45 * boss.shield / CHARGES.length + Math.sin(time * 3) * 0.05; } }
  if (boss.fall) { // beaten: he topples over backwards shouting "TAX FRAUD?!" (a speech bubble over his head), then the win card
    boss.fall += dt; taxBubble(g, S); u.bob.rotation.x = -(Math.min(1, boss.fall / 0.9) ** 2) * 1.45; u.stars.visible = false; u.gun.visible = false;
    if (boss.fall > 0.9 && !boss.burst) { boss.burst = true; burst(g.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffd27a, 140); sfx('stomp'); player.shake = 0.8; }
    if (boss.fall > 3.0) { boss.burst = false; $('#taxbub').classList.remove('on'); bossWin(); }
    return;
  }
  boss.t += dt;
  const dx = player.x - g.position.x, dz = player.z - g.position.z, dist = Math.hypot(dx, dz) || 1;
  const face = (k) => { let dr = Math.atan2(-dx, -dz) - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * (1 - Math.exp(-dt * k)); };
  const inside = (x, z) => x > a.x0 + R + 0.3 && x < a.x1 - R - 0.3 && z > a.z0 + R + 0.3 && z < a.z1 - R - 0.3;
  if (boss.state === 'walk') { // roam (faster and twitchier as he weakens) and pick the next move
    if (!boss.wander || Math.hypot(boss.wander.x - g.position.x, boss.wander.z - g.position.z) < 1 || Math.random() < dt * f * 0.8) boss.wander = { x: a.x0 + R + 2 + Math.random() * (a.x1 - a.x0 - 2 * R - 4), z: a.z0 + R + 2 + Math.random() * (a.z1 - a.z0 - 2 * R - 4) };
    const wx = boss.wander.x - g.position.x, wz = boss.wander.z - g.position.z, wl = Math.hypot(wx, wz) || 1, sp = 2.2 + 2.6 * f;
    g.position.x += wx / wl * sp * dt; g.position.z += wz / wl * sp * dt; face(4);
    if (!boss.timers.length && !boss.haz.some((h) => !h.heart)) { boss.cool -= dt; if (boss.cool <= 0) startAttack(); } // one move at a time: wait till the last one's over
  } else if (boss.state === 'tell') { // the wind-up: he stops, faces you, glows; the warning shapes show where it lands
    const atk = boss.atk; atk.t += dt; face(atk.kind === 'tommy' || atk.kind === 'charge' ? 8 : 3);
    if (atk.kind === 'charge' && boss.lane) { boss.lane.position.set(g.position.x, 0, g.position.z); if (atk.t < atk.tell - 0.6) boss.lane.rotation.y = Math.atan2(-dx, -dz); boss.lane.material.opacity = 0.25 + Math.sin(time * 16) * 0.15; }
    if (atk.lines) atk.lines.forEach((L) => (L.m.material.opacity = 0.3 + Math.sin(time * 14) * 0.2));
    if (atk.marks) atk.marks.forEach((mk) => mk.children.forEach((c) => (c.material.opacity = 0.3 + Math.sin(time * 14) * 0.2)));
    if (atk.t >= atk.tell) { const rec = doAttack(atk); if (boss.state === 'tell') { boss.state = 'walk'; callout(null); } boss.cool = rec + 3.0 - 1.5 * f; if (boss.lane && boss.state !== 'charge') { scene.remove(boss.lane); boss.lane = null; } }
  } else if (boss.state === 'charge') {
    const atk = boss.atk, step = atk.speed * dt, nx = g.position.x + atk.dir.x * step, nz = g.position.z + atk.dir.z * step; atk.left -= step;
    if (!inside(nx, nz)) { boss.state = 'stunned'; boss.st = 2.6 - 0.8 * f; u.stars.visible = true; callout(null); burst(new THREE.Vector3(nx, 2.5, nz), 0xfff0c0, 50); sfx('stomp'); player.shake = Math.max(player.shake, 0.7); toast(`<b>${BOSS.name} slammed into the wall!</b> Dazed - double damage!`, 2000); if (boss.lane) { scene.remove(boss.lane); boss.lane = null; } bossBar(); }
    else { g.position.x = nx; g.position.z = nz; if (atk.left <= 0) { boss.state = 'walk'; callout(null); if (boss.lane) { scene.remove(boss.lane); boss.lane = null; } } }
    if (!atk.hit && Math.hypot(player.x - g.position.x, player.z - g.position.z) < R + 0.6) { atk.hit = true; player.kx += atk.dir.x * 16; player.kz += atk.dir.z * 16; startKnockback(); hurtPlayer(22, `<b>${BOSS.name}</b> ran you over!`); }
  } else if (boss.state === 'stunned') {
    boss.st -= dt; u.stars.rotation.y += dt * 4;
    if (boss.st <= 0) { boss.state = 'walk'; u.stars.visible = false; boss.cool = Math.min(boss.cool, 1.2); bossBar(); }
  }
  g.position.x = THREE.MathUtils.clamp(g.position.x, a.x0 + R + 0.3, a.x1 - R - 0.3); g.position.z = THREE.MathUtils.clamp(g.position.z, a.z0 + R + 0.3, a.z1 - R - 0.3);
  // you can't walk through him: a gentle push out of his body
  const pdx = player.x - g.position.x, pdz = player.z - g.position.z, pd = Math.hypot(pdx, pdz) || 1;
  if (pd < R + 0.45) { const px = g.position.x + pdx / pd * (R + 0.45), pz = g.position.z + pdz / pd * (R + 0.45); if (!blocked(px, player.z)) player.x = px; if (!blocked(player.x, pz)) player.z = pz; }
  for (let i = boss.timers.length - 1; i >= 0; i--) { const tm = boss.timers[i]; tm.t -= dt; if (tm.t <= 0) { boss.timers.splice(i, 1); tm.fn(); } }
  for (let i = boss.haz.length - 1; i >= 0; i--) { const h = boss.haz[i]; if (!h.update(dt, time)) { h.objs.forEach((o) => scene.remove(o)); boss.haz.splice(i, 1); } }
  boss.heartT -= dt; if (boss.heartT <= 0) { dropHeart(); boss.heartT = 20 + Math.random() * 6; }
  updatePins();
  // look: a bounce, a wobble when hit, the move's color while winding up, dark red when enraged
  const tell = boss.state === 'tell', ht = animT - boss.hitT;
  u.bob.position.y = boss.state === 'stunned' ? 0 : tell ? Math.abs(Math.sin(time * 18)) * 0.05 : Math.abs(Math.sin(time * (boss.state === 'charge' ? 14 : 4))) * 0.06;
  u.bob.rotation.z = boss.state === 'stunned' ? Math.sin(time * 3) * 0.08 : Math.sin(time * 4) * 0.04;
  u.bob.rotation.x = boss.state === 'charge' ? -0.25 : tell && boss.atk.kind === 'charge' ? 0.12 : 0;
  if (ht >= 0 && ht < 0.6) { const j = Math.exp(-ht * 6) * Math.sin(ht * 38); u.bob.rotation.z += j * 0.12; u.bob.rotation.x += j * 0.06; }
  boss.body.material.emissive.setHex(tell ? boss.atk.tint : ht >= 0 && ht < 0.12 ? 0x777777 : f > 0.6 ? 0x3a0400 : 0x000000);
  boss.body.material.emissiveIntensity = tell ? 0.7 + Math.sin(time * 22) * 0.5 : 1;
});

let bannerTimer;
function roomBanner(rk) {
  const r = ROOMS[rk]; if (!r) return;
  $('#room-chip').innerHTML = `<span>${esc(r.num)}</span>${esc(r.name)}`;
  const b = $('#banner'); b.querySelector('small').textContent = r.num; b.querySelector('h1').textContent = r.name; b.querySelector('em').textContent = r.blurb || '';
  b.querySelector('.bhint').textContent = TOUCH ? 'Tap anywhere to dismiss' : 'Press Q or click anywhere to dismiss';
  const bt = $('#btour'); bt.hidden = gameMode || !TOUR_ROOMS.includes(rk); bt.querySelector('span').textContent = TOUCH ? 'Tap here for a guided tour of this room' : 'for a guided tour of this room';
  const bn = b.querySelector('.bnarr'); bn.hidden = gameMode || !(r.narrator && TOUR_ROOMS.includes(rk)); if (!bn.hidden) bn.innerHTML = `Tour guide: <b>${esc(r.narrator)}</b>`;
  const sw = b.querySelector('.swbat'); sw.hidden = !r.swbat; if (r.swbat) sw.innerHTML = `<b>SWBAT ${r.swbat}</b>${esc(SWBATS[r.swbat - 1])}`;
  $('#btab span').textContent = (/^Room/.test(r.num) ? r.num : r.short) + (r.swbat ? ` · SWBAT ${r.swbat}` : '');
  bannerRoom = rk; showBanner(); drawDock();
  if (r.hidden && !visited.has(rk)) toast(`Secret discovered: <b>${esc(r.name)}</b>`);
  visited.add(rk); save();
}
// The entry banner tucks itself up into a pull tab at the top edge: on its own after a few seconds, or early on any
// click / tap anywhere (which still does its normal job too) - but clicks in its first second are ignored, so a click
// that was already on its way doesn't flick it away. Its x always works. The tab (or B) brings it back down.
let bannerRoom = null, bannerAt = 0;
function showBanner() {
  const r = ROOMS[bannerRoom], b = $('#banner'); if (!r) return;
  $('#btab').classList.remove('show'); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  bannerAt = performance.now(); clearTimeout(bannerTimer); bannerTimer = setTimeout(hideBanner, r.swbat ? 7000 : 3200);
}
function hideBanner() { clearTimeout(bannerTimer); if (!$('#banner').classList.contains('show')) return; $('#banner').classList.remove('show'); $('#btab').classList.add('show'); }
addEventListener('pointerdown', (e) => { if (e.target.closest?.('#bclose, #btab')) return; if ($('#banner').classList.contains('show') && performance.now() - bannerAt > 1000) hideBanner(); }, true);
$('#bclose').addEventListener('click', (e) => { e.stopPropagation(); hideBanner(); });
$('#btour').addEventListener('click', (e) => { e.stopPropagation(); hideBanner(); startTour(); });
$('#btab').addEventListener('click', (e) => { e.stopPropagation(); showBanner(); });

// Popup card: centered, see-through blurred background, media on top of the text
function openPanel(html, size = '') {
  modalOpen = true; document.exitPointerLock?.(); tourOff();
  const p = $('#panel'); p.className = 'panel ' + size; p.innerHTML = html; p.scrollTop = 0;
  $('#modal').classList.add('show');
}
function closePanel(relock) {
  if (!modalOpen) return; modalOpen = false;
  V.on = false; $('#modal').classList.remove('show'); tourOff();
  if (boss.back) { boss.back = false; fadeTo(() => { teleport('ref'); lastSent.t = 0; }); } // the boss win card closes back to the Final Room
  setTimeout(() => { if (!modalOpen) $('#panel').querySelectorAll('iframe,video').forEach((x) => x.remove()); }, 300);
  openEx = null;
  if (relock) lock(() => lookHint(true)); else lookHint(true);
}
function mediaHTML(ex) {
  if (ex.centerpiece && cpModels.has(ex)) return `<div class="media"><div class="viewer3d"><span class="vhint">${TOUCH ? 'Drag to turn it' : 'Drag to turn it · scroll to zoom'}</span></div><div class="cap">${esc(ex.title)} · a 3D model, drag it to see every side</div></div>`;
  const cap = ex.caption ? `<div class="cap">${esc(ex.caption)} <span>Public domain</span></div>` : '';
  if (ex.video && ex._hasVideo !== false) return `<div class="media"><video src="${esc(ex.video)}" ${IMAGES[ex.img] ? `poster="${IMAGES[ex.img]}"` : ''} controls autoplay playsinline></video>${cap}</div>`;
  if (ex.img && IMAGES[ex.img]) return `<div class="media"><img src="${IMAGES[ex.img]}" alt="${esc(ex.caption || ex.title)}">${cap}</div>`;
  return '';
}
const chartURLs = new Map();
function chartHTML(ch) { if (!chartURLs.has(ch)) chartURLs.set(ch, drawChart(ch).toDataURL('image/jpeg', 0.88)); return `<figure class="chart"><img src="${chartURLs.get(ch)}" alt="${esc(ch.title)}"><figcaption>Quantitative evidence · ${esc(ch.title)}, ${esc(ch.date)}</figcaption></figure>`; }
function creditsHTML() {
  const seen = new Set(), rows = [];
  for (const e of EXHIBITS) { if (e.img && !seen.has(e.img)) { seen.add(e.img); rows.push(`<li>${esc(e.caption || e.title)} <span>Wikimedia Commons: “${esc(e.img)}”</span></li>`); } if (e.video) rows.push(`<li>${esc(e.title)} (film) <span>${esc(e.source || '')}</span></li>`); }
  return `<h3 class="bib-h">Images and films</h3><ol class="bib credits">${rows.join('')}</ol>`;
}
let openEx = null;
function openExhibit(ex, autoplay = false) {
  seenExhibits.add(ex.id); save(); updateHud();
  const eqs = (ex.eq || []).map((q) => `<span class="eq" title="${esc(EQ[q])}">EQ ${q}</span>`).join('');
  let extra = '';
  if (ex.tokenBoard) extra = `<div class="tokens">${TOKENS.map((t, i) => { const c = tokenClaims[t.id]; return `<div class="trow ${c ? 'got' : ''}"><b>${i + 1}</b><div><h4>${esc(t.name)}</h4><p>${c ? 'Collected first by <b>' + esc(c.name) + '</b>' : 'Not yet collected'}</p></div></div>`; }).join('')}</div>`;
  if (ex.team) extra = `<ul class="team">${(CFG.team || []).map((m) => `<li>${m.role ? `<span>${esc(m.role)}</span>` : ''}${esc(m.name)}</li>`).join('')}</ul>`;
  if (ex.bibliography) extra = `<ul class="bib mla">${BIBLIOGRAPHY.map((b) => `<li>${esc(b).replace(/\*([^*]+)\*/g, '<i>$1</i>')}</li>`).join('')}</ul><h3 class="bib-h">Media</h3><ul class="bib mla">${MEDIA_CREDITS.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>${creditsHTML()}`;
  if (ex.centerpiece && cpModels.has(ex) && ex.img && IMAGES[ex.img]) extra += `<figure class="photo"><img src="${IMAGES[ex.img]}" alt="${esc(ex.caption || ex.title)}"><figcaption>${esc(ex.caption || '')} <span>Public domain</span></figcaption></figure>`;
  if (ex.quote) extra += `<blockquote>“${esc(ex.quote.text)}”<cite>- ${esc(ex.quote.who)}</cite></blockquote>`;
  if (ex.chart) extra += chartHTML(ex.chart);
  if (ex.list) extra += `<div class="listbox"><h4>${esc(ex.list.title)}</h4><ul>${ex.list.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (ex.fx) extra += `<div class="effacts"><h4>WWI Effact${ex.fx.length > 1 ? 's' : ''}</h4>${ex.fx.map((n) => `<p>${EFFACT_AUDIO[n] ? `<button type="button" class="fxplay" data-n="${n}" aria-label="Play the reading of Effact ${n}" title="Listen"><svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z"/></svg></button>` : ''}<b>#${n}</b>${esc(EFFACTS[n - 1])}</p>`).join('')}</div>`;
  if (ex.answers) extra += ex.answers.map((a) => `<div class="eqa"><div class="eqa-h"><span class="eq">EQ ${a.eq}</span><p>${esc(EQ[a.eq])}</p></div><p class="ans">${esc(a.answer)}</p><ul>${a.evidence.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
  if (ex.recap) extra += `<div class="recap">${ex.recap.map(([rk, t]) => `<div><b>${esc(ROOMS[rk].num)} · SWBAT ${ROOMS[rk].swbat}</b><h4>${esc(ROOMS[rk].name)}</h4><p>${esc(t)}</p></div>`).join('')}</div>${visitHTML()}`;
  if (ex.station === 'download') extra += `<div class="dl"><div><h4>Download all panels</h4><p>Every exhibit's reading with its picture, film still or 3D artifact, plus quotes, data and Effacts, organized by SWBAT. Black and white, ready to print.</p><button type="button" class="btn" id="dl-panels">Download PDF</button></div><div><h4>Download all MCQs</h4><p>All ${Object.values(TESTS).reduce((n, q) => n + q.length, 0) + TOKENS.length} questions: every room test, the final test and the token questions.</p><label class="chk"><input type="checkbox" id="dl-key" checked> Include the answer key</label><button type="button" class="btn" id="dl-mcq">Download PDF</button></div></div>`;
  if (ex.effects) extra += `<div class="effects"><div><h4>Intended</h4><ul>${ex.effects.intended.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="un"><h4>Unintended</h4><ul>${ex.effects.unintended.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
  const roomEx = roomTour(ex.room), idx = roomEx.indexOf(ex);
  openPanel(`${mediaWithCTA(ex)}
    <div class="m-top"><span class="kind">${esc(ex.kind || '')}</span>${eqs}<span class="pos">${esc(ROOMS[ex.room].num)}${roomEx.length > 1 ? ` · ${idx + 1} of ${roomEx.length}` : ''}</span></div>
    <h2>${esc(ex.title)}</h2>${ex.date ? `<div class="date">${esc(ex.date)}</div>` : ''}
    <div class="m-text">${ex.body ? `<ul class="pts">${ex.body.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}${extra}${testCTA(ex)}${ex.source ? `<div class="src"><b>Source</b> ${esc(ex.source)}</div>` : ''}</div>
    <div class="m-bar"><span class="hint">${closeHint()}</span></div>`, (ex.bibliography || ex.answers || ex.recap ? 'wide' : '') + (TOUR_ROOMS.includes(ex.room) && idx >= 0 && !gameMode ? ' hastour' : ''));
  openEx = ex; tourOn(ex, autoplay); if ($('#panel .viewer3d')) openViewer(ex);
  $('#dl-panels')?.addEventListener('click', () => savePDF('Roaring-Society-Panels.pdf', panelsDoc()));
  $('#dl-mcq')?.addEventListener('click', () => savePDF($('#dl-key').checked ? 'Roaring-Society-MCQs-with-Key.pdf' : 'Roaring-Society-MCQs.pdf', mcqDoc($('#dl-key').checked)));
  const wireTest = () => $('#panel').querySelectorAll('.testgo').forEach((b) => b.onclick = () => openQuiz(testKey(ex), ex)); wireTest();
  const vid = $('#panel video'); if (vid) { vid.volume = 0.9; vid.muted = !SND.on; vid.onerror = () => { ex._hasVideo = false; vid.closest('.media').outerHTML = mediaWithCTA(ex); wireTest(); }; }
}
// ── Guided tour: in each exhibit room the popup has back · play/pause · forward controls floating over its bottom edge.
// The arrows step through the room in tour order (the centerpiece, which holds the room test, always last - there the
// arrows fold into a QUIZ button) and glide you over to stand in front of each item; play / pause runs that item's recorded
// narration (`audio` in content.js) with a seek bar above, and the music ducks under it. Items with no recording yet show a
// faded play button. The Speakeasy is its own short tour. Space starts the tour when you're in one of these rooms.
const TOUR_ROOMS = ['w1', 'w2', 'nook', 'w3', 'w4', 'w5', 'speak'];
function roomTour(rk) {
  const list = EXHIBITS.filter((e) => e.room === rk && !e.station && !(e.sign && !e.body));
  return list.filter((e) => !e.centerpiece).concat(list.filter((e) => e.centerpiece));
}
const narr = new Audio(); narr.preload = 'metadata'; let narrFor = null;
const mmss = (t) => isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';
function tourOff() { $('#tour').classList.remove('on'); narr.pause(); fxAud.pause(); }
// a recorded reading of a WWI Effact plays from the small button in the popup's Effacts box (it and the narration take turns)
const fxAud = new Audio(); fxAud.preload = 'none';
fxAud.addEventListener('play', () => { narr.pause(); fxBtns(); });
// the recordings play 1.5x louder than the file (an HTML audio element tops out at 1), through a gain and a limiter so loud bits don't clip
const NARR_GAIN = 1.5, VOICE_GAIN = { Kumar: 1.5 }; let narrOut = null; // VOICE_GAIN: some recordings came out quieter, so that narrator's are turned up more
function boost(el) {
  const ctx = SND.ctx; if (!ctx || el._boosted) return; ctx.resume?.();
  if (!narrOut) { const g = ctx.createGain(), lim = ctx.createDynamicsCompressor(); g.gain.value = NARR_GAIN; lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.15; g.connect(lim).connect(ctx.destination); narrOut = g; }
  try { ctx.createMediaElementSource(el).connect(narrOut); el._boosted = true; } catch (e) { }
}
for (const el of [narr, fxAud]) el.addEventListener('play', () => { boost(el); SND.ctx?.resume?.(); if (narrOut) narrOut.gain.value = NARR_GAIN * (el === narr && VOICE_GAIN[ROOMS[narrFor?.room]?.narrator] || 1); }); fxAud.addEventListener('pause', fxBtns); fxAud.addEventListener('ended', fxBtns);
function fxBtns() { $('#panel').querySelectorAll('.fxplay').forEach((b) => b.classList.toggle('on', !fxAud.paused && fxAud.dataset.n === b.dataset.n)); }
$('#panel').addEventListener('click', (e) => {
  const b = e.target.closest('.fxplay'); if (!b) return;
  if (!fxAud.paused && fxAud.dataset.n === b.dataset.n) { fxAud.pause(); return; }
  if (fxAud.dataset.n !== b.dataset.n) { fxAud.src = EFFACT_AUDIO[b.dataset.n]; fxAud.dataset.n = b.dataset.n; } else fxAud.currentTime = fxAud.ended ? 0 : fxAud.currentTime;
  fxAud.play().catch(() => { });
});
function tourOn(ex, autoplay) {
  const list = TOUR_ROOMS.includes(ex.room) && !gameMode ? roomTour(ex.room) : [], i = list.indexOf(ex), el = $('#tour');
  if (i < 0) return;
  const last = i === list.length - 1, quiz = !!testKey(ex) && last, nx = el.querySelector('.tnext');
  el.querySelector('.tprev').disabled = i === 0; nx.classList.remove('nudge'); el.classList.toggle('atquiz', quiz); el.classList.toggle('atend', last); el.classList.toggle('noaudio', !ex.audio);
  nx.title = last ? 'Finish: on to the next room' : 'Next item'; nx.setAttribute('aria-label', nx.title);
  // which key does what, right under the buttons: ← back · Space play · (Enter quiz) · → next / finish
  el.querySelector('.tkeys').innerHTML = [i > 0 && ['←', 'Back'], ['Space', ex.audio ? 'Play / pause' : 'Play'], quiz && ['Enter', 'Quiz'], ['→', last ? 'Finish' : 'Next']].filter(Boolean).map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('');
  const play = el.querySelector('.tplay'); play.title = ex.audio ? 'Play the narration' : 'Narration coming soon'; play.setAttribute('aria-disabled', !ex.audio);
  if (narrFor !== ex) { narr.pause(); narrFor = ex; if (ex.audio) { narr.src = ex.audio; narr.load(); } else narr.removeAttribute('src'); el.classList.remove('started'); tourTime(); }
  el.classList.add('on'); tourPlaying();
  if (autoplay && ex.audio) narrPlay();
}
function narrPlay() { fxAud.pause(); narr.play().then(() => $('#tour').classList.add('started')).catch(() => { }); }
function tourPlaying() { $('#tour').classList.toggle('playing', !narr.paused); }
function tourTime() {
  const d = narr.duration, t = narr.currentTime || 0, el = $('#tour');
  el.querySelector('.tcur').textContent = mmss(t); el.querySelector('.tdur').textContent = mmss(d);
  if (!el.dataset.seeking) el.querySelector('.tscrub input').value = d ? Math.round(t / d * 1000) : 0;
}
narr.addEventListener('timeupdate', tourTime); narr.addEventListener('loadedmetadata', tourTime);
narr.addEventListener('play', tourPlaying); narr.addEventListener('pause', tourPlaying);
narr.addEventListener('ended', () => { tourPlaying(); $('#tour .tnext:not(:disabled)')?.classList.add('nudge'); }); // done: the forward button glows
{
  const el = $('#tour'), sk = el.querySelector('.tscrub input');
  el.querySelector('.tplay').addEventListener('click', () => { if (!narrFor?.audio) { toast('Narration for this item is coming soon', 1800); return; } if (narr.paused) narrPlay(); else narr.pause(); });
  el.querySelector('.tprev').addEventListener('click', () => tourStep(-1));
  el.querySelector('.tnext').addEventListener('click', () => tourStep(1));
  el.querySelector('.tquiz').addEventListener('click', () => { const ex = narrFor; if (ex && testKey(ex)) openQuiz(testKey(ex), ex); });
  sk.addEventListener('input', () => { el.dataset.seeking = 1; if (narr.duration) { narr.currentTime = sk.value / 1000 * narr.duration; tourTime(); } });
  sk.addEventListener('change', () => { delete el.dataset.seeking; });
}
// step to the previous / next item: the card cross-fades and you glide over to it (narration only starts when you press play)
let tourBusy = 0;
function tourStep(dir) {
  if (performance.now() < tourBusy) return; // one step at a time (a second click mid-fade would skip an item)
  const ex = openEx; if (!ex || !modalOpen) return; const list = roomTour(ex.room), to = list[list.indexOf(ex) + dir];
  if (!to) { if (dir > 0 && list.includes(ex)) tourFinish(ex); return; } // forward on the last item is Finish
  const p = $('#panel');
  tourBusy = performance.now() + 320; glideTo(to); p.classList.add('swap');
  setTimeout(() => { openExhibit(to); p.scrollTop = 0; requestAnimationFrame(() => p.classList.remove('swap')); }, 170);
}
// Space (or the banner's pill): start the tour at the room's first item
function startTour() {
  if (!joined || modalOpen || gameMode || !TOUR_ROOMS.includes(player.room)) return false; // no tours in Game mode
  const first = roomTour(player.room)[0]; if (!first) return false;
  hideBanner(); glideTo(first); openExhibit(first); return true;
}
// where to stand to look at an item: a few steps out from its wall (or just behind a centerpiece's lectern), facing it
function standFor(ex) {
  if (ex._stand) { const s = ex._stand; return { x: s.x, z: s.z, yaw: Math.atan2(s.x - s.cx, s.z - s.cz), pitch: -0.12 }; }
  if (!ex.at) return null;
  const w = wallPose(...ex.at), fx = Math.sin(w.rot), fz = Math.cos(w.rot);
  for (const d of [2.9, 3.4, 2.4, 3.9]) { const x = w.pos.x + fx * d, z = w.pos.z + fz * d; if (!blocked(x, z)) return { x, z, yaw: w.rot, pitch: 0.22 }; }
  return { x: player.x, z: player.z, yaw: Math.atan2(player.x - w.pos.x, player.z - w.pos.z), pitch: 0.22 };
}
let glide = null;
function glideTo(ex) {
  const s = standFor(ex); if (!s) return;
  glide = { t0: performance.now(), dur: 750, x0: player.x, z0: player.z, y0: player.yaw, p0: player.pitch, s, dy: Math.atan2(Math.sin(s.yaw - player.yaw), Math.cos(s.yaw - player.yaw)) };
}
// Finish (forward on a room's last item): the popup closes and you're standing just outside the doorway that leads on to
// the next room of the tour, facing it (from the Hideout that's Room 2's doorway to Room 3; after the Speakeasy, the Final Room)
function tourFinish(ex) {
  const next = TOUR_ROOMS[TOUR_ROOMS.indexOf(ex.room) + 1] || 'ref', s = doorwayTo(next); if (!s) return;
  closePanel(true); glide = null;
  fadeTo(() => { player.x = s.x; player.z = s.z; player.yaw = s.yaw; player.pitch = 0; player.vx = player.vz = 0; lastSent.t = 0; });
  toast(`Next: <b>${esc(roomLabel(next))}</b>`, 2600);
}
function doorwayTo(nk) {
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], at = (x, y) => roomGrid[y]?.[x];
  for (const d of DOORS) {
    if (!d.tiles.some(([x, y]) => N4.some(([dx, dy]) => at(x + dx, y + dy) === nk))) continue; // this doorway opens into the next room
    for (const [x, y] of d.tiles) for (const [dx, dy] of N4) {
      const k = at(x + dx, y + dy); if (!k || k === 'hall' || k === nk || !ROOMS[k]) continue; // the room on this side of it
      const c = tileCenter(x + dx, y + dy), px = c.x + dx * 1.2, pz = c.z + dy * 1.2; // a step back from the opening, toward the room's middle
      return { x: blocked(px, pz) ? c.x : px, z: blocked(px, pz) ? c.z : pz, yaw: Math.atan2(dx, dy) };
    }
  }
  return null;
}
animated.push(() => {
  if (!glide) return; const g = glide, u = Math.min(1, (performance.now() - g.t0) / g.dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  player.x = g.x0 + (g.s.x - g.x0) * e; player.z = g.z0 + (g.s.z - g.z0) * e; player.yaw = g.y0 + g.dy * e; player.pitch = g.p0 + (g.s.pitch - g.p0) * e; player.vx = player.vz = 0;
  if (u >= 1) glide = null;
});

// ── Room tests (5 questions on each centerpiece) and the Final Room's final test: one question at a time,
// feedback after each answer, then the score; the best score per test is kept (rs_tests) and shown on the Final summary.
const testKey = (ex) => ex.station === 'test' ? 'final' : ex.centerpiece && TESTS[ex.room] ? ex.room : null;
const testName = (k) => k === 'final' ? 'The Final Test' : `${ROOMS[k].num === 'Secret' ? ROOMS[k].short : ROOMS[k].num} Test`;
// the test bar sits in the left (media) column when the popup has one; CSS shows only one of the two copies
const mediaWithCTA = (ex) => { const m = mediaHTML(ex), c = testCTA(ex); return m && c ? m.replace(/<\/div>$/, c + '</div>') : m; };
function testCTA(ex) {
  const k = testKey(ex); if (!k) return '';
  const best = testBest[k];
  return `<div class="testcta"><div><b>${esc(testName(k))}</b><span>${TESTS[k].length} questions${best != null ? ` · your best: ${best}/${TESTS[k].length}` : ''}</span></div><button type="button" class="btn testgo">${best != null ? 'Take it again' : k === 'final' ? 'Start the final test' : 'Take the room test'}</button></div>`;
}
function openQuiz(k, fromEx) {
  const qs = TESTS[k], marks = []; let i = 0;
  const dots = () => `<div class="qdots">${qs.map((_, j) => `<i class="${marks[j] === true ? 'right' : marks[j] === false ? 'wrong' : j === i ? 'cur' : ''}"></i>`).join('')}</div>`;
  const ask = () => {
    const q = qs[i];
    openPanel(`<div class="m-top center"><span class="kind">${esc(testName(k))}</span></div>${dots()}<h2 class="center qn">Question ${i + 1} of ${qs.length}</h2>
      <div class="check"><p>${esc(q.q)}</p><div class="opts">${q.options.map((op, j) => `<button data-i="${j}"><b>${'ABCD'[j]}</b>${esc(op)}</button>`).join('')}</div><div class="why"></div></div>
      <div class="m-bar"><span class="hint">${closeHint()}</span><button type="button" class="btn qnext" hidden>${i + 1 < qs.length ? 'Next question' : 'See my score'}</button></div>`, 'quiz');
    const btns = $('#panel').querySelectorAll('.opts button');
    btns.forEach((b) => b.onclick = () => {
      const ok = +b.dataset.i === q.answer; marks[i] = ok;
      btns.forEach((x) => (x.disabled = true)); b.classList.add(ok ? 'right' : 'wrong'); if (!ok) btns[q.answer].classList.add('right');
      $('#panel .why').innerHTML = `<b>${ok ? 'Correct!' : `Not quite - the answer is ${'ABCD'[q.answer]}.`}</b> ${esc(q.why || '')}`;
      $('#panel .qdots').outerHTML = dots();
      const nx = $('#panel .qnext'); nx.hidden = false; nx.onclick = () => { i++; if (i < qs.length) ask(); else done(); };
    });
  };
  const done = () => {
    const score = marks.filter(Boolean).length, n = qs.length; testBest[k] = Math.max(testBest[k] ?? 0, score); save();
    const msg = score === n ? 'Perfect score!' : score >= n - 1 ? 'Excellent - almost perfect.' : score >= n / 2 ? 'Good work. Review the exhibits you missed and try again.' : k === 'final' ? 'Walk back through the rooms, then try again.' : 'Look around this room\'s exhibits, then try again.';
    i = -1;
    openPanel(`<div class="m-top center"><span class="kind">${esc(testName(k))}</span></div><div class="score"><b>${score}</b><span>/ ${n}</span></div>${dots()}
      <p class="lead center">${msg}${testBest[k] > score ? ` Your best is ${testBest[k]}/${n}.` : ''}</p>
      <div class="qact"><button type="button" class="btn qagain">Try again</button>${fromEx ? `<button type="button" class="qback">Back to ${esc(fromEx.title)}</button>` : ''}</div>
      <div class="m-bar"><span class="hint">${closeHint()}</span></div>`, 'quiz');
    $('#panel .qagain').onclick = () => openQuiz(k, fromEx);
    $('#panel .qback')?.addEventListener('click', () => openExhibit(fromEx));
    if (score === n) toast(`<b>${esc(testName(k))}: ${score}/${n}</b>`, 2600);
  };
  ask();
}
// the Final summary's "your visit": exhibits seen, tokens, hidden items, the Final Boss, every test's best score
function visitHTML() {
  const real = EXHIBITS.filter((e) => !e.station && !['lobby', 'speak'].includes(e.room));
  const rows = Object.keys(TESTS).map((k) => `<li><span>${esc(k === 'final' ? 'Final test' : ROOMS[k].num === 'Secret' ? ROOMS[k].short + ' (secret room)' : ROOMS[k].num + ' · ' + ROOMS[k].short)}</span><b>${testBest[k] != null ? `${testBest[k]}/${TESTS[k].length}` : '-'}</b></li>`).join('');
  return `<div class="visit"><h4>Your visit</h4><ul><li><span>Exhibits opened</span><b>${real.filter((e) => seenExhibits.has(e.id)).length}/${real.length}</b></li><li><span>Game mode tokens</span><b>${myFound.size}/${TOKENS.length}</b></li><li><span>Hidden items found</span><b>${myItems.size}/${ITEMS.length}</b></li><li><span>Final Boss</span><b>${bossWon ? 'Beaten' : '-'}</b></li>${rows}</ul></div>`;
}
// ── 3D viewer in a centerpiece's popup: a copy of the room's object on its own little stage. Drag to turn it,
// scroll (or pinch-free: drag only on touch) to zoom; it turns slowly by itself when left alone. One small
// renderer (pixel ratio 1) is made once and reused; while it is up, the museum behind the popup isn't re-rendered.
const V = { r: null, s: null, c: null, obj: null, yaw: 0.7, pitch: 0.32, zoom: 1, dist: 5, cy: 1, drag: null, idle: 0, on: false, w: 0, h: 0 };
function viewerSetup() {
  if (V.r) return;
  V.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); V.r.setPixelRatio(1);
  V.r.toneMapping = renderer.toneMapping; V.r.toneMappingExposure = 0.85; V.r.outputColorSpace = renderer.outputColorSpace;
  V.s = new THREE.Scene(); V.s.environment = scene.environment;
  V.s.add(new THREE.HemisphereLight(0xfff0d8, 0x2a2018, 2.4));
  const key = new THREE.DirectionalLight(0xffe2b8, 3.2); key.position.set(4, 6, 5); V.s.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 1.2); rim.position.set(-5, 3, -4); V.s.add(rim);
  V.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: M.radial || radialTex(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })); V.s.add(V.floor);
  V.c = new THREE.PerspectiveCamera(35, 4 / 3, 0.05, 200);
  const cv = V.r.domElement;
  cv.addEventListener('pointerdown', (e) => { V.drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!V.drag) return; V.yaw -= (e.clientX - V.drag.x) * 0.01; V.pitch = Math.max(-0.15, Math.min(1.35, V.pitch + (e.clientY - V.drag.y) * 0.008)); V.drag = { x: e.clientX, y: e.clientY }; });
  const up = () => { V.drag = null; V.idle = performance.now(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); V.zoom = Math.max(0.55, Math.min(1.7, V.zoom * (e.deltaY > 0 ? 1.1 : 0.91))); V.idle = performance.now(); }, { passive: false });
}
// a light copy: same geometry + materials, none of the click / glow data (Object3D.clone would deep-copy userData)
function lightCopy(src) { const d = src.isMesh ? new THREE.Mesh(src.geometry, src.material) : new THREE.Group(); d.position.copy(src.position); d.quaternion.copy(src.quaternion); d.scale.copy(src.scale); d.visible = src.visible; for (const k of src.children) d.add(lightCopy(k)); return d; }
function stageModel(ex) {
  viewerSetup();
  if (V.obj) V.s.remove(V.obj);
  const o = V.obj = lightCopy(cpModels.get(ex)); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
  o.traverse((m) => { if (m.isMesh && m.material?.side === THREE.BackSide && m.material.blending === THREE.AdditiveBlending) m.visible = false; }); // no glow outline in here
  V.s.add(o); o.updateMatrixWorld(true);
  const box = new THREE.Box3(); o.traverse((m) => { if (m.isMesh && m.visible) box.expandByObject(m); });
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  o.position.set(-c.x, -box.min.y, -c.z);
  const rad = Math.max(size.x, size.z) * 0.5;
  V.floor.scale.setScalar(rad * 1.5); V.floor.position.y = 0.005;
  V.cy = size.y * 0.42; V.dist = Math.max(size.length() * 0.5, 0.8) / Math.sin(THREE.MathUtils.degToRad(V.c.fov / 2)) * 0.78;
  V.yaw = 0.7; V.pitch = 0.32; V.zoom = 1; V.idle = 0; V.w = V.h = 0;
}
function openViewer(ex) {
  stageModel(ex);
  $('#panel .viewer3d').prepend(V.r.domElement);
  if (!V.on) { V.on = true; requestAnimationFrame(viewerLoop); }
}
function viewerLoop() {
  const cv = V.r.domElement;
  if (!V.on || !cv.isConnected) { V.on = false; return; }
  requestAnimationFrame(viewerLoop);
  const box = cv.parentElement, w = box.clientWidth, h = box.clientHeight;
  if (w && h && (w !== V.w || h !== V.h)) { V.w = w; V.h = h; V.r.setSize(w, h, false); V.c.aspect = w / h; V.c.updateProjectionMatrix(); }
  if (!V.drag && performance.now() - V.idle > 2500) V.yaw += 0.004;
  placeViewerCam(); V.r.render(V.s, V.c);
}
function placeViewerCam() {
  const R = V.dist * V.zoom * Math.max(1, 1.25 / V.c.aspect);
  V.c.position.set(Math.sin(V.yaw) * Math.cos(V.pitch) * R, V.cy + Math.sin(V.pitch) * R, Math.cos(V.yaw) * Math.cos(V.pitch) * R); V.c.lookAt(0, V.cy, 0);
}
// a still of a centerpiece for the panels PDF (rendered on the viewer's stage, then copied off)
function snapModel(ex) {
  stageModel(ex); V.on = false; V.r.setSize(800, 600, false); V.c.aspect = 4 / 3; V.c.updateProjectionMatrix(); placeViewerCam(); V.r.render(V.s, V.c);
  const c = mkCanvas(800, 600), g = c.getContext('2d'); g.fillStyle = '#2a241c'; g.fillRect(0, 0, 800, 600); g.drawImage(V.r.domElement, 0, 0); V.w = V.h = 0; return c;
}
// ── Download station: two PDFs written right here in the browser (no library, nothing sent anywhere).
// A tiny PDF writer: Letter pages in black and white, the built-in Times fonts (WinAnsi), word-wrapped with canvas text
// metrics (Times New Roman has Times' widths), headings, bullets, quotes, pictures (JPEG, greyscale), the credit line
// in the footer and page numbers. A doc is a list of [style, text, keep] and ['img', {src | chart | model, cap}].
const PDF_ST = { title: [26, 2, 32], h1: [18, 2, 23], h2: [14.5, 2, 19], h3: [12.5, 2, 16], p: [11, 1, 14.5], li: [11, 1, 14.5], q: [11, 3, 14.5], meta: [9.5, 3, 12.5], opt: [11, 1, 14.5], qq: [11.5, 2, 15], key: [11, 1, 14.5], credit: [11, 1, 15] };
const WIN = { 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 8230: 133, 8364: 128, 8482: 153 };
const pdfBytes = (t) => [...t].map((ch) => { const c = ch.codePointAt(0); return c < 128 || (c >= 160 && c < 256) ? c : WIN[c] || (c === 8202 || c === 8201 ? 32 : 63); });
const creditLine = () => $('#credit').textContent.trim(); // "11-2 Team C - …", the same line as the bottom of every screen
// every picture goes in as a greyscale JPEG, at most 760 px on its long side
async function pdfImage(it) {
  let src;
  if (it.model) src = snapModel(it.model);
  else if (it.chart) src = drawChart(it.chart);
  else src = await imgLoad(it.src);
  const s = Math.min(1, 760 / Math.max(src.width, src.height)), w = Math.round(src.width * s), h = Math.round(src.height * s), c = mkCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.filter = 'grayscale(1)'; g.drawImage(src, 0, 0, w, h);
  const b64 = c.toDataURL('image/jpeg', 0.78).split(',')[1], bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { w, h, bytes };
}
async function savePDF(name, doc) {
  toast('Preparing <b>' + esc(name) + '</b>…', 2000);
  const imgs = await Promise.all(doc.map(([st, it]) => st === 'img' ? pdfImage(it).catch(() => null) : null));
  const PW = 612, PH = 792, ML = 64, MR = 64, MT = 66, MB = 64, cv = mkCanvas(8, 8).getContext('2d');
  const width = (t, size, f) => { cv.font = `${f === 2 ? 'bold ' : f === 3 ? 'italic ' : ''}100px "Times New Roman", Times, serif`; return cv.measureText(t).width * size / 100; };
  const pages = []; let ops = [], used = new Set(), y = PH - MT;
  const newPage = () => { if (ops.length) pages.push({ ops, used }); ops = []; used = new Set(); y = PH - MT; };
  const hex = (t) => '<' + pdfBytes(t).map((b) => b.toString(16).padStart(2, '0')).join('') + '>';
  const text = (x, yy, t, size, f) => ops.push(`BT /F${f} ${size} Tf 0 g 1 0 0 1 ${x.toFixed(1)} ${yy.toFixed(1)} Tm ${hex(t)} Tj ET`);
  const wrap = (t, size, f, maxW) => { const lines = []; let line = ''; for (const w of t.split(' ')) { const tt = line ? line + ' ' + w : w; if (width(tt, size, f) > maxW && line) { lines.push(line); line = w; } else line = tt; } if (line) lines.push(line); return lines; };
  doc.forEach(([st, raw, keep = 0], di) => {
    if (st === 'page') { newPage(); return; }
    if (st === 'img') {
      const im = imgs[di]; if (!im) return;
      let w = Math.min(280, PW - ML - MR), h = w * im.h / im.w; if (h > 190) { h = 190; w = h * im.w / im.h; }
      const capL = raw.cap ? wrap(raw.cap, 9.5, 3, PW - ML - MR - 40) : [], need = 8 + h + capL.length * 12 + 6;
      if (y - need < MB) newPage(); else y -= 8;
      const x = (PW - w) / 2; y -= h;
      ops.push(`q ${w.toFixed(1)} 0 0 ${h.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} cm /Im${di} Do Q`, `0.5 G 0.5 w ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`); used.add(di);
      capL.forEach((l) => { y -= 12; text((PW - width(l, 9.5, 3)) / 2, y, l, 9.5, 3); });
      y -= 6; return;
    }
    const [size, f, lh] = PDF_ST[st], t = String(raw).replace(/\*([^*]+)\*/g, '$1');
    const ind = st === 'li' || st === 'opt' ? 16 : st === 'q' ? 18 : 0, maxW = PW - ML - MR - ind - (st === 'q' ? 18 : 0);
    const lines = wrap(t, size, f, maxW), center = st === 'title' || st === 'credit';
    const before = { title: 0, h1: 18, h2: 13, h3: 10, p: 3, li: 2, q: 5, meta: 1, opt: 1, qq: 10, key: 6, credit: 4 }[st];
    const need = before + lines.length * lh + keep + (st === 'h3' ? 50 : st === 'h1' || st === 'h2' ? 90 : 0); // a heading stays with what follows, a question with its options
    if (y - need < MB) newPage(); else if (y < PH - MT) y -= before;
    lines.forEach((l, i) => {
      y -= lh * (i ? 1 : 0.85);
      if (i === 0 && st === 'li') text(ML + 4, y, '•', size, 1);
      if (st === 'q' && i === 0) ops.push(`0.55 g ${ML + 2} ${(y - (lines.length - 1) * lh - 4).toFixed(1)} 2 ${(lines.length * lh + 2).toFixed(1)} re f`);
      text(center ? (PW - width(l, size, f)) / 2 : ML + ind, y, l, size, f);
      if (st === 'h1' && i === lines.length - 1) { ops.push(`0 G 0.6 w ${ML} ${(y - 6).toFixed(1)} m ${PW - MR} ${(y - 6).toFixed(1)} l S`); y -= 6; }
    });
    y -= st === 'q' ? 4 : 0;
  });
  newPage();
  // assemble (binary, for the JPEGs): catalog, page tree, 3 fonts, the pictures, then each page + its content stream
  const objs = [], total = pages.length, add = (o) => { objs.push(o); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add('');
  for (const bf of ['Times-Roman', 'Times-Bold', 'Times-Italic']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${bf} /Encoding /WinAnsiEncoding >>`);
  const imObj = {};
  imgs.forEach((im, i) => { if (im) imObj[i] = add([`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`, im.bytes, '\nendstream']); });
  const kids = [], foot = creditLine();
  pages.forEach((p, i) => {
    const num = `Page ${i + 1} of ${total}`;
    const tail = `BT /F3 8.5 Tf 0 g 1 0 0 1 ${ML} 36 Tm ${hex(foot)} Tj ET BT /F3 8.5 Tf 1 0 0 1 ${(PW - MR - width(num, 8.5, 3)).toFixed(1)} 36 Tm ${hex(num)} Tj ET 0.6 G 0.4 w ${ML} 48 m ${PW - MR} 48 l S`;
    const body = p.ops.concat(tail).join('\n'), c = add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    const xo = [...p.used].map((k) => `/Im${k} ${imObj[k]} 0 R`).join(' ');
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${xo ? ` /XObject << ${xo} >>` : ''} >> /Contents ${c} 0 R >>`));
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
  const parts = [], offs = []; let len = 0;
  const put = (x) => { if (typeof x === 'string') x = new Uint8Array(pdfBytesRaw(x)); parts.push(x); len += x.length; };
  put('%PDF-1.4\n');
  objs.forEach((o, i) => { offs.push(len); put(`${i + 1} 0 obj\n`); for (const piece of Array.isArray(o) ? o : [o]) put(piece); put('\nendobj\n'); });
  const xref = len;
  put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: 'application/pdf' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`Downloading <b>${esc(name)}</b>`, 2400);
}
const pdfBytesRaw = (s) => { const b = new Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
// rooms in SWBAT order (Room 3 covers SWBAT 2, the Hideout sits with Room 2, the Speakeasy with Room 5)
const swbatRooms = () => SWBATS.map((s, i) => [i + 1, s, ['w1', 'w2', 'nook', 'w3', 'w4', 'w5', 'speak'].filter((k) => ROOMS[k].swbat === i + 1)]);
const roomLabel = (k) => ROOMS[k].num === 'Secret' ? `${ROOMS[k].name} (secret room)` : `${ROOMS[k].num} · ${ROOMS[k].name}`;
// the panels file is history only: no sources, and none of the few bullets that are museum directions or game hints
const PLAY_TIP = /Game mode|Rumor has it|Look along|look for a doorway|Look at the ship|You found the speakeasy/i;
const pdfCap = (s) => String(s || '').replace(/\s*\((Library of Congress|Smithsonian Institution|silent|silent newsreel)\)\.?$/i, '.').replace(/\.\.$/, '.');
function exhibitDoc(ex, d) {
  const pic = (ex.centerpiece && cpModels.has(ex)) || (ex.img && IMAGES[ex.img]);
  d.push(['h3', ex.title, pic ? 230 : 0]); // the title stays on the same page as its picture
  const meta = [ex.kind, ex.date, ex.eq?.length ? 'EQ ' + ex.eq.join(', ') : ''].filter(Boolean).join(' · '); if (meta) d.push(['meta', meta, pic ? 215 : 0]);
  if (ex.centerpiece && cpModels.has(ex)) d.push(['img', { model: ex, cap: `${ex.title} (the museum's 3D model)` }]);
  else if (ex.img && IMAGES[ex.img]) d.push(['img', { src: IMAGES[ex.img], cap: (ex.video ? 'Film still: ' : '') + pdfCap(ex.caption) }]);
  for (const b of ex.body || []) if (!PLAY_TIP.test(b)) d.push(['li', b]);
  if (ex.centerpiece && ex.img && IMAGES[ex.img]) d.push(['img', { src: IMAGES[ex.img], cap: pdfCap(ex.caption) }]);
  if (ex.quote) d.push(['q', `“${ex.quote.text}” - ${ex.quote.who}`]);
  if (ex.chart) d.push(['img', { chart: ex.chart, cap: `${ex.chart.title}, ${ex.chart.date} (${ex.chart.unit})` }]);
  if (ex.list) { d.push(['p', ex.list.title + ':']); for (const x of ex.list.items) d.push(['li', x]); }
  if (ex.effects) { d.push(['p', 'Intended effects:']); ex.effects.intended.forEach((x) => d.push(['li', x])); d.push(['p', 'Unintended effects:']); ex.effects.unintended.forEach((x) => d.push(['li', x])); }
  if (ex.fx) for (const n of ex.fx) d.push(['meta', `WWI Effact #${n}: ${EFFACTS[n - 1]}`]);
}
const pdfCover = (sub) => [['title', 'The Roaring Society'], ['credit', sub], ['credit', creditLine()]];
function panelsDoc() {
  const d = pdfCover('Every museum panel, organized by SWBAT');
  d.push(['h1', 'Introduction']); exhibitDoc(EXHIBITS.find((e) => e.id === 'timeline'), d);
  d.push(['h2', 'Essential Questions']); for (const [k, q] of Object.entries(EQ)) d.push(['li', `${k} - ${q}`]);
  for (const [n, s, rooms] of swbatRooms()) {
    d.push(['page'], ['h1', `SWBAT ${n}`], ['q', s]);
    for (const k of rooms) { d.push(['h2', roomLabel(k)]); for (const ex of EXHIBITS.filter((e) => e.room === k)) exhibitDoc(ex, d); }
  }
  const eqa = EXHIBITS.find((e) => e.answers), sum = EXHIBITS.find((e) => e.recap);
  d.push(['page'], ['h1', 'Answering the Essential Questions']);
  for (const a of eqa.answers) { d.push(['h3', `EQ ${a.eq} - ${EQ[a.eq]}`], ['q', a.answer]); a.evidence.forEach((x) => d.push(['li', x])); }
  d.push(['h1', 'Summary']); sum.body.forEach((x) => d.push(['li', x]));
  for (const [k, t] of sum.recap) d.push(['p', `${roomLabel(k)} (SWBAT ${ROOMS[k].swbat}): ${t}`]);
  return d;
}
function mcqDoc(withKey) {
  const d = pdfCover('Multiple-choice questions, organized by SWBAT');
  d.push(['meta', 'Every room test, the Game mode token questions and the final test. Choose the best answer.']);
  const key = []; let n = 0;
  const q = (x) => { n++; d.push(['qq', `${n}. ${x.q}`, x.options.length * 14.5 + 4]); x.options.forEach((o, i) => d.push(['opt', `${'ABCD'[i]}.  ${o}`])); key.push([n, x]); };
  for (const [sn, , rooms] of swbatRooms()) {
    d.push(['h1', `SWBAT ${sn}`]);
    for (const k of rooms) {
      if (TESTS[k]) { d.push(['h2', `${roomLabel(k)} - room test`]); TESTS[k].forEach(q); }
      const t = TOKENS.find((t) => t.room === k); if (t) { d.push(['h2', `${roomLabel(k)} - Game mode token`]); q(t); }
    }
  }
  d.push(['h1', 'The Final Test']); TESTS.final.forEach(q);
  if (withKey) { d.push(['page'], ['h1', 'Answer Key']); for (const [i, x] of key) d.push(['key', `${i}. ${'ABCD'[x.answer]} - ${x.options[x.answer]}.${x.why ? ' ' + x.why : ''}`]); }
  return d;
}
// Pointer lock can fail (Chrome refuses a re-lock right after Esc, or without a gesture): fall back to the "click to look around" hint - a click never brings up the pause card; only Esc does
let lockFail = null;
function lock(onFail) { if (TOUCH) return; lockFail = onFail || (() => lookHint(true)); try { const p = renderer.domElement.requestPointerLock(); p?.catch?.(() => lockFail?.()); } catch (e) { lockFail(); } }
document.addEventListener('pointerlockerror', () => lockFail?.());
function showPause(v) { const s = !!(v && joined && !modalOpen && !dead && !TOUCH); $('#pause').classList.toggle('show', s); if (s) lookHint(false); }
function lookHint(v) { $('#lookhint').classList.toggle('show', !!(v && joined && !modalOpen && !dead && !TOUCH && document.pointerLockElement !== renderer.domElement)); }

// ═════════════════════════ SOUND (1920s jazz record + crackle + room tone; projector in Game mode) ═════════════════════════
const SND = { ctx: null, on: true, tracks: {}, vol: 0.75 }; // vol: master level of the music + ambience
try { SND.on = localStorage.getItem('rs_sound') !== 'off'; } catch (e) { }
function initSound() {
  const AC = window.AudioContext || window.webkitAudioContext; if (SND.ctx || !AC) return;
  const ctx = SND.ctx = new AC(); SND.master = ctx.createGain(); SND.master.gain.value = SND.on ? SND.vol : 0; SND.master.connect(ctx.destination);
  const track = (name, url, filter) => {
    const el = new Audio(url); el.loop = true; el.preload = 'auto';
    const gain = ctx.createGain(); gain.gain.value = 0; let node = ctx.createMediaElementSource(el);
    if (filter) { SND.filter = ctx.createBiquadFilter(); SND.filter.type = 'lowpass'; SND.filter.frequency.value = 16000; node.connect(SND.filter); node = SND.filter; }
    node.connect(gain); gain.connect(SND.master); if (SND.on) el.play().catch(() => { }); SND.tracks[name] = { el, gain };
  };
  track('jazz', 'assets/audio/jazz.mp3', true); track('crackle', 'assets/audio/crackle.mp3'); track('room', 'assets/audio/roomtone.mp3'); track('proj', 'assets/audio/projector.mp3');
}
function updateSound() {
  if (!SND.ctx) return; const now = SND.ctx.currentTime, R = player.room;
  let jazz = 0.16, cut = 16000, crackle = 0.2, room = 0.3, proj = 0;
  if (R === 'w5') { const d = Math.hypot(player.x - SPEAK_DOOR.x, player.z - SPEAK_DOOR.z); jazz = 0.14 + 0.32 * Math.max(0, 1 - d / 16); cut = 600; } // the band in the Speakeasy next door
  if (R === 'speak') { jazz = 0.55; cut = 16000; crackle = 0.1; }
  if (R === 'nook') { jazz = 0.05; cut = 450; }
  if (R === 'arena') { jazz = 0.42; crackle = 0.12; }
  if (R === 'vault') { jazz = 0.1; cut = 900; } // behind a foot of steel // Big Al's Warehouse: the band is playing
  if (gameMode) { proj = 0.3; jazz *= 0.6; }
  const duck = !narr.paused || !fxAud.paused ? 0.5 : modalOpen ? 0.7 : 1; // the music drops to half under narration (popup films are silent, so they don't duck it)
  const set = (k, v) => SND.tracks[k]?.gain.gain.setTargetAtTime(v * duck, now, 0.35);
  set('jazz', jazz); set('crackle', crackle); set('room', room); set('proj', proj);
  SND.filter?.frequency.setTargetAtTime(cut, now, 0.4);
}
function toggleSound(v = !SND.on) {
  SND.on = v; try { localStorage.setItem('rs_sound', v ? 'on' : 'off'); } catch (e) { }
  // off really means off: the tracks are paused (not just turned down) and a playing popup film is muted too
  if (SND.ctx) { SND.ctx.resume?.(); SND.master.gain.setTargetAtTime(v ? SND.vol : 0, SND.ctx.currentTime, 0.1); }
  for (const { el } of Object.values(SND.tracks)) { if (v) el.play().catch(() => { }); else el.pause(); }
  const pv = $('#panel video'); if (pv) pv.muted = !v;
  $('#snd b').textContent = v ? 'on' : 'off'; toast(v ? '♪ Music on' : 'Music off · press <b>M</b> to turn it back on', 1800);
}

// ═════════════════════════ MINIMAP (circular radar: centred on you, turns with you, compass on the rim) ═════════════════════════
const mini = $('#minimap').getContext('2d');
function drawMiniMap() {
  const c = mini.canvas, W = c.width, H = c.height, cx = W / 2, cy = H / 2, Rr = W / 2 - 6, s = 13, px = player.x / T * s, pz = player.z / T * s, yaw = player.yaw;
  const toScreen = (wx, wz) => { const dx = wx - px, dz = wz - pz; return [cx + dx * Math.cos(yaw) - dz * Math.sin(yaw), cy + dx * Math.sin(yaw) + dz * Math.cos(yaw)]; };
  mini.clearRect(0, 0, W, H);
  mini.save(); mini.beginPath(); mini.arc(cx, cy, Rr, 0, Math.PI * 2); mini.clip();
  const bg = mini.createRadialGradient(cx, cy, 0, cx, cy, Rr); bg.addColorStop(0, 'rgba(26,30,38,0.92)'); bg.addColorStop(1, 'rgba(8,10,14,0.92)'); mini.fillStyle = bg; mini.fillRect(0, 0, W, H);
  // range rings
  mini.strokeStyle = 'rgba(212,173,85,0.12)'; mini.lineWidth = 1.5; for (const k of [0.33, 0.66]) { mini.beginPath(); mini.arc(cx, cy, Rr * k, 0, Math.PI * 2); mini.stroke(); }
  // the floor plan, rotated so your view points up
  mini.save(); mini.translate(cx, cy); mini.rotate(yaw); mini.translate(-px, -pz);
  mini.fillStyle = 'rgba(232,220,196,0.42)';
  for (const d of DOORS) for (const [x, y] of d.tiles) mini.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
  for (const [k, r] of Object.entries(ROOMS)) { if (r.arena || r.vault) continue; // the boss fight's and the Vault's sealed rooms are never on the map
    const x = r.x0 * s, y = r.y0 * s, w = (r.x1 - r.x0 + 1) * s, h = (r.y1 - r.y0 + 1) * s, cur = player.room === k;
    mini.fillStyle = cur ? 'rgba(212,173,85,0.26)' : r.hidden ? 'rgba(60,40,30,0.75)' : 'rgba(30,38,54,0.85)';
    mini.strokeStyle = cur ? '#f6e2a0' : r.hidden ? 'rgba(232,150,90,0.8)' : 'rgba(212,173,85,0.6)'; mini.lineWidth = cur ? 3.5 : 2;
    mini.beginPath(); mini.roundRect(x + 2, y + 2, w - 4, h - 4, 8); mini.fill(); mini.stroke();
  }
  if (!boss.on && !inVault()) for (const o of others.values()) { mini.fillStyle = o.data.color || '#fff'; mini.strokeStyle = '#000'; mini.lineWidth = 2; mini.beginPath(); mini.arc(o.grp.position.x / T * s, o.grp.position.z / T * s, 6, 0, 7); mini.fill(); mini.stroke(); }
  mini.restore();
  // room labels stay upright
  mini.textAlign = 'center'; mini.textBaseline = 'middle';
  for (const [k, r] of Object.entries(ROOMS)) { if (r.arena || r.vault) continue;
    const [lx, ly] = toScreen((r.x0 + r.x1 + 1) / 2 * s, (r.y0 + r.y1 + 1) / 2 * s); if (Math.hypot(lx - cx, ly - cy) > Rr + 30) continue;
    mini.font = '600 ' + (r.hidden ? 15 : 17) + 'px ' + SANS; mini.lineWidth = 4; mini.strokeStyle = 'rgba(8,10,14,0.85)'; mini.fillStyle = r.hidden ? '#f0b07a' : player.room === k ? '#fff4d0' : '#e8dcc4';
    const label = r.hidden ? r.short : (r.num === 'Start' || r.num === 'End' ? '' : r.num.replace('Room ', '') + ' · ') + r.short;
    mini.strokeText(label, lx, ly); mini.fillText(label, lx, ly);
  }
  // you: fixed arrow pointing up with a view cone
  mini.fillStyle = 'rgba(255,240,200,0.18)'; mini.beginPath(); mini.moveTo(cx, cy); mini.arc(cx, cy, Rr * 0.55, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); mini.closePath(); mini.fill();
  mini.fillStyle = '#ffffff'; mini.strokeStyle = '#1a1206'; mini.lineWidth = 3; mini.beginPath(); mini.moveTo(cx, cy - 14); mini.lineTo(cx + 10, cy + 10); mini.lineTo(cx, cy + 4); mini.lineTo(cx - 10, cy + 10); mini.closePath(); mini.fill(); mini.stroke();
  mini.restore();
  // rim: gold bezel, ticks every 15°, and N / E / S / W that orbit as you turn
  mini.strokeStyle = 'rgba(212,173,85,0.85)'; mini.lineWidth = 3; mini.beginPath(); mini.arc(cx, cy, Rr, 0, Math.PI * 2); mini.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + yaw, l = i % 6 ? 6 : 12; mini.strokeStyle = i % 6 ? 'rgba(212,173,85,0.45)' : 'rgba(246,226,160,0.9)'; mini.lineWidth = 2; mini.beginPath(); mini.moveTo(cx + Math.sin(a) * Rr, cy - Math.cos(a) * Rr); mini.lineTo(cx + Math.sin(a) * (Rr - l), cy - Math.cos(a) * (Rr - l)); mini.stroke(); }
  [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]].forEach(([t, a0]) => {
    const a = a0 + yaw, x = cx + Math.sin(a) * (Rr - 24), y = cy - Math.cos(a) * (Rr - 24);
    if (t === 'N') { mini.fillStyle = '#d4ad55'; mini.beginPath(); mini.arc(x, y, 14, 0, Math.PI * 2); mini.fill(); mini.fillStyle = '#1a1206'; mini.font = '700 17px ' + SANS; }
    else { mini.fillStyle = 'rgba(232,220,196,0.75)'; mini.font = '600 14px ' + SANS; }
    mini.fillText(t, x, y + 1);
  });
}

// ═════════════════════════ IDLE KICK ═════════════════════════
// No key, mouse or touch for 30 minutes (window in front or not): you leave the museum - your bean disappears for everyone,
// nothing more is sent, the sound stops - and a card says why, with a button that brings you back in (a fresh load).
const IDLE_MS = 30 * 60 * 1000; let lastInput = performance.now(), kicked = false;
for (const ev of ['keydown', 'mousemove', 'mousedown', 'pointerdown', 'touchstart', 'wheel']) addEventListener(ev, () => { lastInput = performance.now(); }, { passive: true, capture: true });
setInterval(() => {
  if (!joined || kicked || performance.now() - lastInput < IDLE_MS) return;
  kicked = true; if (myRef) myRef.remove().catch(() => { }); if (boss.on) endBoss('fled');
  for (const { el } of Object.values(SND.tracks)) el.pause(); narr.pause(); fxAud.pause(); document.exitPointerLock?.();
  $('#kicked').classList.add('on');
}, 15000);
$('#kicked button').addEventListener('click', () => location.reload());

// ═════════════════════════ INPUT ═════════════════════════
addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (!joined) return;
  if (e.code === 'KeyM' && !e.repeat) toggleSound();
  if (e.code === 'KeyH' && !e.repeat) { if (TOUCH) disableTouch(); else if (!dead && !cine) giveHint(); }
  // in touch mode by accident (a tap on a touchscreen laptop)? Using the keyboard to move or act switches back to mouse & keyboard
  if (TOUCH && !e.repeat && /^(Key[WASDEGMQFI]|Arrow|Space|Enter|NumpadEnter|Escape)/.test(e.code)) disableTouch();
  if (dead || cine) { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); return; } // knocked out: only the respawn question works (and nothing during the Vault's cutscene)
  // Q closes whatever is open: a popup, the pause card, the room banner
  if (e.code === 'KeyQ' && !e.repeat) { closeAny(); return; }
  // E brings the room's entry banner back (or tucks it away)
  if (e.code === 'KeyE' && !e.repeat && bannerRoom && !modalOpen) { if ($('#banner').classList.contains('show')) hideBanner(); else showBanner(); }
  // paused: Esc does nothing - only a click unpauses (and re-locks the mouse)
  if (!modalOpen && $('#pause').classList.contains('show') && e.code === 'Escape') { e.preventDefault(); return; }
  // Esc never closes a popup (only × or a click outside does), and never pauses while one is open
  if (modalOpen) {
    if (e.code === 'Escape') e.preventDefault();
    if ($('#tour').classList.contains('on') && !e.repeat) {
      if (e.code === 'Space') { e.preventDefault(); $('#tour .tplay').click(); }
      if (e.code === 'ArrowLeft') tourStep(-1); if (e.code === 'ArrowRight') tourStep(1);
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && $('#tour').classList.contains('atquiz')) { e.preventDefault(); $('#tour .tquiz').click(); }
    }
    return;
  }
  if (e.code === 'Space' && !e.repeat && startTour()) { e.preventDefault(); return; }
  keys[e.code] = true;
  if (e.code === 'KeyG') setGameMode(!gameMode);
  if (e.code === 'KeyF' && !e.repeat && !boss.on) startBoss();
  if (e.code === 'KeyI' && !e.repeat) $('#kc-game').classList.toggle('info'); // what Game mode is (and the Vault's prize)
  if (e.code === 'Enter') interact();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
function closeAny() {
  if ($('#kc-game').classList.contains('info')) { $('#kc-game').classList.remove('info'); return; }
  if (modalOpen) { closePanel(true); return; } // (knocked out, only a right answer closes it)
  if ($('#pause').classList.contains('show')) { showPause(false); lock(); return; }
  if ($('#banner').classList.contains('show')) hideBanner();
}
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('pointerlockchange', () => { const locked = document.pointerLockElement === renderer.domElement; document.body.classList.toggle('locked', locked); if (locked) { lockFail = null; showPause(false); lookHint(false); } else showPause(true); });
document.addEventListener('mousemove', (e) => { if (document.pointerLockElement !== renderer.domElement || cine) return; player.yaw -= e.movementX * 0.0022; player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - e.movementY * 0.0022)); });
// Mouse: when the pointer is locked, a click opens what's under the crosshair. When it isn't (or the browser
// won't lock it, e.g. inside an embedded preview), click-and-drag looks around and a plain click locks / opens.
const mdrag = { on: false, x: 0, y: 0, moved: 0 };
renderer.domElement.addEventListener('mousedown', (e) => {
  if (!joined || modalOpen || TOUCH || e.button !== 0 || cine) return;
  if (document.pointerLockElement === renderer.domElement) { if (boss.on) throwItem(); else interact(); return; }
  Object.assign(mdrag, { on: true, x: e.clientX, y: e.clientY, moved: 0 });
});
addEventListener('mousemove', (e) => {
  if (!mdrag.on || document.pointerLockElement === renderer.domElement || cine) return;
  const dx = e.clientX - mdrag.x, dy = e.clientY - mdrag.y; mdrag.x = e.clientX; mdrag.y = e.clientY; mdrag.moved += Math.abs(dx) + Math.abs(dy);
  player.yaw -= dx * 0.004; player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * 0.004));
});
addEventListener('mouseup', (e) => {
  if (!mdrag.on) return; mdrag.on = false;
  if (mdrag.moved < 6 && joined && !modalOpen) { if (boss.on) { throwItem(e.clientX, e.clientY); lock(); } else if (hover) interact(); else lock(); }
});
$('#boss-leave').addEventListener('click', () => leaveBoss());
$('#pause').addEventListener('click', (e) => { if (e.target.closest('#pause-snd')) { toggleSound(); return; } if (e.target.closest('#pause-leave')) { leaveBoss(); return; } showPause(false); lock(); });
$('#snd').addEventListener('click', () => toggleSound());
// clicking anywhere outside the card fades it out and drops you back into the museum
$('#modal').addEventListener('mousedown', (e) => { if (!e.target.closest('#panel, #tour')) closePanel(true); }); // the tour controls float just outside the card but belong to it

let hover = null; const ray = new THREE.Raycaster(); ray.far = 7; const CENTER = new THREE.Vector2(0, 0);
let promptHTML = '', promptOn = false;
function updateHover() {
  if (!joined || modalOpen || dead || TOUCH || boss.on || cine) { hover = null; if (promptOn) { promptOn = false; $('#prompt').classList.remove('show'); $('#crosshair').classList.remove('on'); } return; } // in the boss fight a click throws
  ray.setFromCamera(CENTER, camera);
  const h = rayHits(ray).find((h) => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return (!(h.object.userData.token || h.object.userData.item) || h.distance < 4.5) && (!h.object.userData.player || h.distance < HIT_REACH + 0.6); });
  hover = h ? h.object : null; const pr = $('#prompt');
  if (hover) { const u = hover.userData; const label = u.exhibit ? u.exhibit.title + (u.exhibit.centerpiece && TESTS[u.exhibit.room] ? ' · reading + room test' : '') : u.gramophone ? (SND.on ? 'Stop the record' : 'Play the record') : u.vault ? (vaultOpen ? 'Step into the Vault' : `The Vault · ${myFound.size} of ${TOKENS.length} tokens`) : u.vaultExit ? 'Back to the Overview' : u.vaultHat ? 'The Golden Fedora' : u.token ? 'Collect token' : u.item ? 'Pick up ' + u.item.name : u.player ? 'Hit ' + (others.get(u.player)?.data.name || 'them') : '';
    const html = `<b>${TOUCH ? 'Tap' : 'Click'}</b>${esc(label)}`; if (html !== promptHTML) { pr.innerHTML = promptHTML = html; } if (!promptOn) { promptOn = true; pr.classList.add('show'); $('#crosshair').classList.add('on'); } }
  else if (promptOn) { promptOn = false; pr.classList.remove('show'); $('#crosshair').classList.remove('on'); }
}
// touch: left thumb stick walks, dragging anywhere else looks around, a quick tap opens what you tapped
const joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 };
{
  const pad = $('#joy'), knob = $('#joy i'), R = 46;
  const moveJoy = (e) => { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  const endJoy = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); const r = pad.getBoundingClientRect(); joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; pad.setPointerCapture(e.pointerId); moveJoy(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveJoy(e); });
  pad.addEventListener('pointerup', endJoy); pad.addEventListener('pointercancel', endJoy);
  const looks = new Map(), cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || !joined || modalOpen) return; enableTouch(e); looks.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { const l = looks.get(e.pointerId); if (!l) return; player.yaw -= (e.clientX - l.x) * 0.0055; player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - (e.clientY - l.y) * 0.0055)); l.x = e.clientX; l.y = e.clientY; });
  const endLook = (e) => { const l = looks.get(e.pointerId); if (!l) return; looks.delete(e.pointerId); if (e.type === 'pointerup' && performance.now() - l.t < 300 && Math.hypot(e.clientX - l.sx, e.clientY - l.sy) < 12) tapAt(e.clientX, e.clientY); };
  cv.addEventListener('pointerup', endLook); cv.addEventListener('pointercancel', endLook);
  $('#t-game').addEventListener('click', () => joined && !modalOpen && setGameMode(!gameMode));
  $('#t-snd').addEventListener('click', () => toggleSound());
}
// No crosshair on touch: a tap opens whatever is at or near the finger (rings of rays out to ~60 px, nearest ring wins),
// and a ring pops where you tapped so you know it registered.
const TAP_RINGS = [[0, 1], [30, 8], [60, 12]], tapV = new THREE.Vector2();
function tapAt(x, y) {
  if (boss.on) { throwItem(x, y); return; } // in the boss fight a tap throws toward the finger
  let h = null;
  for (const [r, n] of TAP_RINGS) {
    for (let i = 0; i < n && !h; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      ray.setFromCamera(tapV.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
      h = rayHits(ray).find((h) => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return !(h.object.userData.token || h.object.userData.item) || h.distance < 4.5; });
    }
    if (h) break;
  }
  const fx = document.createElement('div'); fx.className = 'tapfx' + (h ? ' hit' : ''); fx.style.left = x + 'px'; fx.style.top = y + 'px';
  fx.addEventListener('animationend', () => fx.remove()); document.body.appendChild(fx);
  if (h) { hover = h.object; interact(); }
}
// phones: on Enter, go full screen and hold landscape where the browser allows it
function goLandscape() { if (!TOUCH || document.fullscreenElement) return; const el = document.documentElement; Promise.resolve(el.requestFullscreen?.({ navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); }
// browsers only allow full screen from a tap, so on a phone every tap puts it back if it was left (swiped away, app switch)
const PHONE = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
addEventListener('touchend', () => { if (joined && PHONE) goLandscape(); }, { passive: true });
function interact() {
  if (!hover || dead) return; const u = hover.userData;
  if (u.exhibit) openExhibit(u.exhibit);
  else if (u.gramophone) toggleSound();
  else if (u.token) openTokenQuestion(u.token);
  else if (u.vault) openVault();
  else if (u.vaultExit) leaveVault();
  else if (u.vaultHat) prizePanel();
  else if (u.item) collectItem(u.item);
  else if (u.player) hitPlayer(u.player);
}

// ═════════════════════════ PARTICLES ═════════════════════════
function burst(pos, color = 0xffb030, n = 70) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) { p.set([pos.x, pos.y, pos.z], i * 3); v.push(new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 4 + 1, (Math.random() - 0.5) * 4)); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.09, transparent: true, depthWrite: false }); mat.userData.noSepia = true;
  const pts = new THREE.Points(g, mat); scene.add(pts); let life = 1.6;
  const fn = (t, dt) => { life -= dt; const a = g.attributes.position; for (let i = 0; i < n; i++) { v[i].y -= 6 * dt; a.setXYZ(i, a.getX(i) + v[i].x * dt, Math.max(0.02, a.getY(i) + v[i].y * dt), a.getZ(i) + v[i].z * dt); } a.needsUpdate = true; mat.opacity = Math.max(0, life / 1.6); if (life <= 0) { scene.remove(pts); animated.splice(animated.indexOf(fn), 1); } };
  animated.push(fn);
}

// ═════════════════════════ DOORWAY CULLING ═════════════════════════
// Rooms only see each other through the 1-tile door corridors, so every frame we work out which rooms the camera can
// actually see - top-down, the view wedge narrowed through each doorway's two openings in turn - and skip drawing the
// rest. Exact, not a guess: a room is skipped only when no sight line reaches it (the walls would hide it anyway).
// Lights, avatars and museum-wide meshes (merged floors / walls) stay where they are and are always drawn.
const cull = { groups: {}, links: {}, doorAt: {}, merged: {}, on: false }, cullV = new THREE.Vector3(), cullD = new THREE.Vector3();
// ── Static merging: a room's meshes that never move and share a material (and the same clickable exhibit and glow) are baked into
// one mesh, so the GPU gets one draw call instead of dozens - same picture. Left alone: anything an animation moves, centerpiece
// hidden things (tokens), sprites, instanced and see-through (non-additive) meshes.
const roomSettle = {}; let movingObjs = null;
function findMoving() { // run every animation at two moments in every room and see what moves
  const before = new Map(); scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) before.set(o, o.matrixWorld.clone()); });
  const keep = { on: SND.on, joined, room: player.room }; SND.on = true; joined = true;
  for (const room of [null, ...Object.keys(ROOMS)]) { player.room = room; for (const t of [1.37, 4.11]) animated.forEach((f) => f(t, 0.37)); }
  SND.on = keep.on; joined = keep.joined; player.room = keep.room; scene.updateMatrixWorld(true);
  const moving = new Set(); for (const [o, m] of before) if (!o.matrixWorld.equals(m)) moving.add(o); return moving;
}
// a click / tap ray that hits a merged mesh is turned back into a hit on the original piece it came from (its exhibit, glow, ...);
// pieces that were never clickable don't count, just as before they were merged
// pieces that were never clickable don't count, just as before they were merged. Anything out of the ray's reach (or that it
// misses) is skipped before its triangles are tested - the same hits as ray.intersectObjects(interactables), for a fraction of the work.
const _sph = new THREE.Sphere(), _inv = new THREE.Matrix4(), _lray = new THREE.Ray(), _cv = new THREE.Vector3(), CHUNK = 16;
function chunksOf(g) { // the box around every run of 16 triangles, in the mesh's own space (worked out once per geometry)
  if (g.userData.chunks) return g.userData.chunks;
  const pos = g.attributes.position, idx = g.index, n = (idx ? idx.count : pos.count) / 3, out = [];
  for (let t = 0; t < n; t += CHUNK) {
    const box = new THREE.Box3(), e = Math.min(n, t + CHUNK);
    for (let i = t * 3; i < e * 3; i++) box.expandByPoint(_cv.fromBufferAttribute(pos, idx ? idx.getX(i) : i));
    out.push({ start: t, end: e, box });
  }
  return (g.userData.chunks = out);
}
// The nearest triangle of o (from..to) the ray hits, only testing the runs whose box it passes through. The same rules as
// three.js's own raycast (which side of a face counts, near / far), but it only keeps the nearest hit, which is all a click needs.
const _tp = new THREE.Vector3();
// ray / triangle test on plain numbers (the same maths and face-side rules as THREE.Ray.intersectTriangle); the distance along
// the ray, or -1. side: 0 both faces, 1 front only, 2 back only
function triHit(o, d, A, a, b, c, side) {
  const ax = A[a], ay = A[a + 1], az = A[a + 2];
  const e1x = A[b] - ax, e1y = A[b + 1] - ay, e1z = A[b + 2] - az, e2x = A[c] - ax, e2y = A[c + 1] - ay, e2z = A[c + 2] - az;
  const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
  let DdN = d.x * nx + d.y * ny + d.z * nz, sign;
  if (DdN > 0) { if (side === 1) return -1; sign = 1; } else if (DdN < 0) { if (side === 2) return -1; sign = -1; DdN = -DdN; } else return -1;
  const qx = o.x - ax, qy = o.y - ay, qz = o.z - az;
  const DdQxE2 = sign * (d.x * (qy * e2z - qz * e2y) + d.y * (qz * e2x - qx * e2z) + d.z * (qx * e2y - qy * e2x)); if (DdQxE2 < 0) return -1;
  const DdE1xQ = sign * (d.x * (e1y * qz - e1z * qy) + d.y * (e1z * qx - e1x * qz) + d.z * (e1x * qy - e1y * qx)); if (DdE1xQ < 0 || DdQxE2 + DdE1xQ > DdN) return -1;
  const QdN = -sign * (qx * nx + qy * ny + qz * nz); return QdN < 0 ? -1 : QdN / DdN;
}
function castRange(o, ray, hits, from, to) {
  const g = o.geometry, m = o.material, pos = g.attributes.position;
  if (Array.isArray(m) || pos.isInterleavedBufferAttribute || pos.itemSize !== 3) { g.setDrawRange(from * 3, Math.min(to - from, 1e9) * 3); o.raycast(ray, hits); g.setDrawRange(0, Infinity); return; } // (three.js's own way)
  _lray.copy(ray.ray).applyMatrix4(_inv.copy(o.matrixWorld).invert());
  const A = pos.array, I = g.index?.array, side = m.side === THREE.FrontSide ? 1 : m.side === THREE.BackSide ? 2 : 0, lo = _lray.origin, ld = _lray.direction;
  let bestT = Infinity, bestF = -1;
  for (const c of chunksOf(g)) {
    if (c.end <= from || c.start >= to || !_lray.intersectsBox(c.box)) continue;
    for (let t = Math.max(from, c.start), e = Math.min(to, c.end); t < e; t++) {
      const i = t * 3, h = I ? triHit(lo, ld, A, I[i] * 3, I[i + 1] * 3, I[i + 2] * 3, side) : triHit(lo, ld, A, i * 3, i * 3 + 3, i * 3 + 6, side);
      if (h >= 0 && h < bestT) { bestT = h; bestF = t; }
    }
  }
  if (bestF < 0) return;
  const p = _lray.at(bestT, _tp).applyMatrix4(o.matrixWorld), dist = ray.ray.origin.distanceTo(p);
  if (dist >= ray.near && dist <= ray.far) hits.push({ distance: dist, point: p.clone(), faceIndex: bestF, object: o });
}
function rayHits(ray) {
  const hits = [], r = ray.ray, far = ray.far;
  for (const o of interactables) {
    if (!o.visible) continue; if (o.isInstancedMesh || o.isSprite || !o.geometry) { o.raycast(ray, hits); continue; }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    _sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (_sph.distanceToPoint(r.origin) > far || !r.intersectsSphere(_sph)) continue;
    const P = o.userData.parts; if (!P) { castRange(o, ray, hits, 0, Infinity); continue; }
    let start = 0;
    for (const p of P) { // only the clickable pieces the ray can reach
      if (p.obj && p.box.distanceToPoint(r.origin) <= far && r.intersectsBox(p.box)) castRange(o, ray, hits, start, p.end);
      start = p.end;
    }
  }
  hits.sort((a, b) => a.distance - b.distance);
  const out = [];
  for (const h of hits) {
    const P = h.object.userData.parts; if (!P) { out.push(h); continue; }
    let i = 0; while (i < P.length - 1 && P[i].end <= h.faceIndex) i++;
    if (P[i].obj) out.push({ ...h, object: P[i].obj });
  }
  return out;
}
function mergeStatic(root) {
  // the popup's 3D viewer copies a centerpiece's model, so it keeps an unmerged copy of its own before the room's is merged
  for (const [ex, m] of cpModels) { let inRoot = false; for (let a = m; a; a = a.parent) if (a === root) inRoot = true; if (inRoot) cpModels.set(ex, lightCopy(m)); }
  const ids = new Map(), id = (x) => x ? (ids.has(x) ? ids.get(x) : (ids.set(x, ids.size + 1), ids.size)) : 0;
  const buckets = new Map(); root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || movingObjs.has(o) || o.userData.dynamic) return; // dynamic: moves later, though not yet (the Vault's door)
    for (let a = o; a && a !== root; a = a.parent) if (!a.visible) return; // (the room group itself may be culled right now)
    const m = o.material, g = o.geometry; if (m.transparent && m.blending !== THREE.AdditiveBlending) return; // see-through layers keep their depth order
    if (g.morphAttributes.position || o.matrixWorld.determinant() < 0) return;
    const u = o.userData, attrs = Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize + g.attributes[k].array.constructor.name).join();
    const key = [m.uuid, attrs, !!g.index, o.renderOrder, o.frustumCulled, id(u.token), u.noHull ? 1 : 0].join('|'); // different exhibits share a mesh: clicks find theirs by the face that was hit (`parts`)
    if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o);
  });
  const inter = new Set(interactables); let removed = 0;
  const merged = new Set(); for (const list of buckets.values()) if (list.length > 1) list.forEach((o) => merged.add(o));
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const boxes = [], geo = mergeGeometries(list.map((o) => { const c = o.geometry.clone().applyMatrix4(o.matrixWorld); c.clearGroups(); c.computeBoundingBox(); boxes.push(c.boundingBox); return c; })); // one material, so face groups don't matter if (!geo) continue;
    const mesh = new THREE.Mesh(geo, list[0].material); mesh.renderOrder = list[0].renderOrder; mesh.frustumCulled = list[0].frustumCulled;
    const parts = []; let tris = 0, clickable = false;
    for (const o of list) {
      tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      const hit = inter.delete(o); clickable ||= hit; parts.push({ end: tris, box: boxes[parts.length], obj: hit ? { userData: o.userData, parent: mesh, visible: true } : null });
      for (const c of [...o.children]) if (!merged.has(c)) root.attach(c); // anything hanging off it that wasn't merged itself stays put
      o.parent.remove(o);
    }
    mesh.userData.parts = parts; if (clickable) inter.add(mesh); root.add(mesh); removed += list.length - 1;
  }
  interactables.length = 0; interactables.push(...inter);
  return removed;
}
function setupCulling() {
  for (const k of Object.keys(ROOMS)) { cull.groups[k] = new THREE.Group(); cull.links[k] = []; }
  for (const d of DOORS) {
    const xs = d.tiles.map((t) => t[0]), ys = d.tiles.map((t) => t[1]), horiz = ys.every((y) => y === ys[0]);
    const lo = Math.min(...(horiz ? xs : ys)), hi = Math.max(...(horiz ? xs : ys)), c = horiz ? ys[0] : xs[0];
    const cell = (i) => horiz ? roomGrid[c][i] : roomGrid[i][c], a = cell(lo - 1), b = cell(hi + 1);
    const seg = (i) => horiz ? [i * T, c * T, i * T, (c + 1) * T] : [c * T, i * T, (c + 1) * T, i * T]; // an opening, x1 z1 x2 z2
    const sa = seg(lo), sb = seg(hi + 1); if (!cull.links[a] || !cull.links[b]) continue;
    cull.links[a].push({ to: b, segs: [sa, sb] }); cull.links[b].push({ to: a, segs: [sb, sa] });
    for (const [x, y] of d.tiles) cull.doorAt[y * GW + x] = { a, b, sa, sb };
  }
  const box = new THREE.Box3(), M = 0.6;
  for (const o of [...scene.children]) {
    if (o.isLight || o.isCamera) continue;
    let cone = false, avatar = false; o.traverse((c) => { if (c.material === coneMat) cone = true; if (c.userData.player) avatar = true; }); if (cone) continue;
    if (avatar) continue; // other players' beans (already here when the page loads) move about and leave: never filed into a room // light cones ignore fog and glow from afar: always drawn
    box.setFromObject(o); if (box.isEmpty()) continue;
    const k = o.userData.room || Object.keys(ROOMS).find((k) => { const r = ROOMS[k]; return box.min.x >= r.x0 * T - M && box.max.x <= (r.x1 + 1) * T + M && box.min.z >= r.y0 * T - M && box.max.z <= (r.y1 + 1) * T + M; });
    if (k) cull.groups[k].add(o);
  }
  for (const g of Object.values(cull.groups)) scene.add(g);
  cull.on = true;
  movingObjs = findMoving();
  if (/nomerge/.test(location.search)) return; // ?nomerge: compare without it
  for (const [k, g] of Object.entries(cull.groups)) Promise.all(roomSettle[k] || []).then(() => { cull.merged[k] = mergeStatic(g); });
  // the hall's loose static meshes (door trims and the like, never culled) are merged as one more group
  const hall = new THREE.Group(); hall.name = 'hall-static';
  for (const o of [...scene.children]) if (o.isMesh && !o.isInstancedMesh && !movingObjs.has(o) && !o.children.length && !(o.material.transparent && o.material.blending !== THREE.AdditiveBlending)) hall.attach(o);
  scene.add(hall); cull.merged.hall = mergeStatic(hall);
}
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function updateCulling() {
  if (!cull.on) return;
  const seen = visibleRooms(); // null = can't tell (looking steeply up / down, or outside the map): draw everything
  for (const [k, g] of Object.entries(cull.groups)) g.visible = !seen || seen.has(k);
  updateLights(seen);
}
function visibleRooms() {
  const p = camera.position, cell = roomGrid[Math.floor(p.z / T)]?.[Math.floor(p.x / T)];
  // the view wedge, as angles around "straight ahead" (yaw): the four corner rays of the frustum, flattened onto the floor
  const dir = camera.getWorldDirection(cullD), fwd = Math.atan2(dir.z, dir.x); let lo = Infinity, hi = -Infinity, all = !cell;
  const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tw = th * camera.aspect;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cullV.set(sx * tw, sy * th, -1).applyQuaternion(camera.quaternion);
    if (cullV.x * Math.cos(fwd) + cullV.z * Math.sin(fwd) <= 0.01) { all = true; break; } // looking steeply up / down: draw everything
    const a = wrapA(Math.atan2(cullV.z, cullV.x) - fwd); lo = Math.min(lo, a); hi = Math.max(hi, a);
  }
  if (all) return null;
  lo -= 0.05; hi += 0.05;
  const span = ([x1, z1, x2, z2]) => {
    const a = wrapA(Math.atan2(z1 - p.z, x1 - p.x) - fwd), b = wrapA(Math.atan2(z2 - p.z, x2 - p.x) - fwd);
    return Math.abs(a - b) > Math.PI - 0.02 ? [-Math.PI, Math.PI] : [Math.min(a, b) - 0.03, Math.max(a, b) + 0.03]; // standing in the opening: it covers everything
  };
  // a room lying wholly past the fog's far end draws as flat fog color, exactly like the wall behind it: skip it too
  const fogged = (k) => { const r = ROOMS[k]; let d = Infinity; for (const x of [r.x0 * T, (r.x1 + 1) * T]) for (const z of [r.y0 * T, (r.y1 + 1) * T]) for (const y of [0, WH]) d = Math.min(d, (x - p.x) * dir.x + (y - p.y) * dir.y + (z - p.z) * dir.z); return d > scene.fog.far; };
  const seen = new Set();
  const walk = (room, from, l, h, segs = []) => {
    for (const s of segs) { const [a, b] = span(s); l = Math.max(l, a); h = Math.min(h, b); if (l >= h) return; }
    if (!fogged(room)) seen.add(room);
    for (const L of cull.links[room]) if (L.to !== from) walk(L.to, room, l, h, L.segs);
  };
  if (cell === 'hall') { const d = cull.doorAt[Math.floor(p.z / T) * GW + Math.floor(p.x / T)]; if (d) { walk(d.a, d.b, lo, hi, [d.sa]); walk(d.b, d.a, lo, hi, [d.sb]); } else seen.add(null); }
  else walk(cell, null, lo, hi);
  return seen.has(null) ? null : seen;
}

// ═════════════════════════ LIGHT POOL ═════════════════════════
// Every lit pixel loops over every point light in the scene, so 10 room lights cost 10x per pixel even where most can't
// reach. Instead the shaders see a small fixed pool (LIGHT_SLOTS) and each frame we copy in just the lights that can
// touch something you can see: their range must overlap a visible room (or its door corridors), be inside the view
// and not lie wholly past the fog. The others light nothing on screen, so the picture is the same. (If ever more are
// in play than slots - only in rare long views - the nearest win; the far ones would be deep in fog anyway.)
const LIGHT_SLOTS = 5, lightPool = [], lightSrc = [], lightFr = new THREE.Frustum(), lightM = new THREE.Matrix4(), lightS = new THREE.Sphere();
function setupLightPool() {
  scene.traverse((o) => { if (o.isPointLight) lightSrc.push(o); });
  for (const l of lightSrc) { l.updateMatrixWorld(); l.parent.remove(l); } // the real lights keep their settings (and flicker) off-scene
  for (let i = 0; i < LIGHT_SLOTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 1, 2); scene.add(l); lightPool.push(l); }
  updateLights(null);
}
function updateLights(seen) {
  if (!lightPool.length) return;
  const p = camera.position, dir = cullD; camera.getWorldDirection(dir);
  lightM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); lightFr.setFromProjectionMatrix(lightM);
  const live = [], E = 2 * T + 0.1; // a visible room's box, grown to cover its door corridors
  for (const L of lightSrc) {
    if (L.intensity <= 0) continue;
    const r = L.distance || 1e4; lightS.set(L.position, r);
    if (!lightFr.intersectsSphere(lightS)) continue;
    if ((L.position.x - p.x) * dir.x + (L.position.y - p.y) * dir.y + (L.position.z - p.z) * dir.z - r > scene.fog.far) continue;
    if (seen && ![...seen].some((k) => { const R = ROOMS[k], x0 = R.x0 * T - E, x1 = (R.x1 + 1) * T + E, z0 = R.y0 * T - E, z1 = (R.y1 + 1) * T + E;
      const dx = Math.max(x0 - L.position.x, 0, L.position.x - x1), dz = Math.max(z0 - L.position.z, 0, L.position.z - z1); return dx * dx + dz * dz < r * r; })) continue;
    live.push([L, Math.max(0, L.position.distanceTo(p) - r)]);
  }
  live.sort((a, b) => a[1] - b[1]); lightPool.over = Math.max(0, live.length - LIGHT_SLOTS);
  lightPool.forEach((slot, i) => {
    const L = live[i]?.[0];
    if (!L) { slot.intensity = 0; return; }
    slot.position.copy(L.position); slot.color.copy(L.color); slot.intensity = L.intensity; slot.distance = L.distance; slot.decay = L.decay;
  });
}

// ═════════════════════════ LOOP ═════════════════════════
const clock = new THREE.Clock(); let mmTimer = 0;
function frame() {
  requestAnimationFrame(frame); fitRenderer();
  const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
  updatePlayer(dt);
  FTIME.value = time; filmJitter(dt);
  const sk = player.shake * player.shake * 0.015, st = performance.now() / 22;
  const hop = Math.abs(Math.sin(player.bob * 2)), wad = Math.sin(player.bob * 2), mov = Math.min(1, Math.hypot(player.vx, player.vz) / 5); // a bouncy little hop and a side-to-side waddle while you walk
  camera.position.set(player.x + Math.cos(player.yaw) * wad * 0.015 * mov, EYE + (hop * 0.042 - 0.021) * mov, player.z - Math.sin(player.yaw) * wad * 0.015 * mov);
  camera.rotation.set(player.pitch + Math.sin(st) * sk, player.yaw + Math.cos(st * 1.3) * sk, Math.sin(st * 0.7) * sk + player.lean + wad * 0.007 * mov);
  const rk = roomGrid[Math.floor(player.z / T)]?.[Math.floor(player.x / T)];
  if (joined && introDone && !cine && rk && rk !== 'hall' && rk !== player.room) { player.room = rk; roomBanner(rk); } // the first banner waits until the intro guide is closed
  animated.forEach((f) => f(time, dt)); animateOthers(dt, time); netTick(performance.now()); updateHover(); updateGlows(dt, time);
  SEPIA.value += ((gameMode ? 1 : 0) - SEPIA.value) * (1 - Math.exp(-dt * 3));
  camera.updateMatrixWorld(); updateCulling();
  if (!(V.on && modalOpen)) renderer.render(scene, camera); // a 3D-viewer popup covers the museum: it holds its last frame
  mmTimer += dt; if (mmTimer > 0.1 && joined) { mmTimer = 0; drawMiniMap(); syncWallVideos(); updateSound(); }
}
// Phones often fire resize before the new size is known (rotating, entering full screen), so the canvas is checked every frame
// against the size it is actually shown at, and the buffer and camera follow it.
let fitW = 0, fitH = 0;
function fitRenderer() {
  const c = renderer.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
  if (w === fitW && h === fitH) return; fitW = w; fitH = h;
  camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); renderer.getDrawingBufferSize(FRES.value);
}
addEventListener('resize', fitRenderer); addEventListener('orientationchange', () => setTimeout(fitRenderer, 250)); document.addEventListener('fullscreenchange', fitRenderer);
// Game mode: slight frame jitter / gate weave of an old projector (a CSS nudge, no extra render pass)
let jitT = 0;
function filmJitter(dt) {
  const cv = renderer.domElement;
  if (SEPIA.value < 0.02) { if (cv.style.transform) cv.style.transform = ''; return; }
  if ((jitT -= dt) > 0) return; jitT = 0.05 + Math.random() * 0.09;
  const s = SEPIA.value, jump = Math.random() < 0.035 ? 7 : 0;
  cv.style.transform = `translate(${((Math.random() - 0.5) * 2.2 * s).toFixed(1)}px, ${(((Math.random() - 0.5) * 2.6 + jump) * s).toFixed(1)}px) scale(${1 + 0.014 * s})`;
}

// ── "Stuck?": an "H Hint" key card sits above the G / I / Space cards; after 20 s of play with no click, tap or action key
// (walking and looking around don't count) it starts to glow. H (or tapping it) opens a hint right in the card, read from where
// you are and what you've done - the boss fight, the Vault, Game mode's tokens, unopened exhibits, the room test, a hidden
// item, the next room - and a gold arrow points at the thing to do for 9 s (over it on screen, at the screen's edge when not).
const IDLE_HINT = 20, HINT_ROUTE = ['lobby', 'w1', 'w2', 'nook', 'w3', 'w4', 'w5', 'speak', 'ref'];
let idleT = 0, hintT = 0, hintTarget = null;
function poke() { idleT = 0; $('#kc-hint').classList.remove('glow'); }
addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#kc-hint')) poke(); }, true);
addEventListener('keydown', (e) => { if (!/^(Key[WASDH]|Arrow|Shift|Control|Alt|Meta)/.test(e.code)) poke(); }, true);
$('#kc-hint').addEventListener('click', (e) => { e.stopPropagation(); if (hintT) hideHint(); else giveHint(); });
animated.push((t, dt) => {
  if (!joined) return;
  const playing = introDone && !modalOpen && !dead && !cine && !kicked && !$('#pause').classList.contains('show') && !$('#controls').classList.contains('show');
  if (playing && !hintT) { idleT += dt || 0; if (idleT > IDLE_HINT) $('#kc-hint').classList.add('glow'); }
  if (hintT > 0) { hintT -= dt || 0; placeHintPin(); if (hintT <= 0) hideHint(); }
});
function giveHint() {
  if (!joined) return; const h = pickHint(), c = $('#kc-hint');
  c.querySelector('.ht').innerHTML = h.text; c.classList.remove('glow'); c.classList.add('open'); hintT = 9; hintTarget = h.target || null; idleT = 0;
}
function hideHint() { hintT = 0; hintTarget = null; $('#kc-hint').classList.remove('open'); $('#hintpin').style.display = 'none'; idleT = 0; }
// where an exhibit is: a centerpiece's middle, or the middle of its spot on the wall
function exPos(e) {
  if (e._stand) return new THREE.Vector3(e._stand.cx, 2.0, e._stand.cz);
  if (e.at && e.at.length > 2) { const w = wallPose(...e.at); return new THREE.Vector3(w.pos.x, 2.6, w.pos.z); }
  return null;
}
// a spot just through the doorway that leads toward another room
function doorTarget(k) { const d = doorwayTo(k); return d ? new THREE.Vector3(d.x - Math.sin(d.yaw) * 2.6, 2.2, d.z - Math.cos(d.yaw) * 2.6) : null; }
function nearestTo(list) { let best = null, bd = 1e9; for (const [o, p] of list) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = [o, p]; } } return best; }
function pickHint() {
  const here = roomGrid[Math.floor(player.z / T)]?.[Math.floor(player.x / T)], rk = here && here !== 'hall' ? here : player.room; // where you're standing (in a corridor: the last room)
  if (boss.on) {
    if (boss.shield > 0) return { text: `<b>Crack his shield</b> · click to throw · ${boss.shield} more hit${boss.shield > 1 ? 's' : ''}`, target: boss.grp.position.clone().setY(4) };
    const heart = boss.haz.find((h) => h.heart);
    if (player.hp < 45 && heart) return { text: '<b>Low health</b> · grab the glowing heart (+20)', target: heart.objs[0].position.clone() };
    return { text: '<b>Throw between his moves</b> · dodge the red beams and lines · bait his charge into a wall', target: boss.grp.position.clone().setY(4) };
  }
  if (inVault()) return { text: '<b>Way out</b> · click the glow on the far wall', target: new THREE.Vector3(VROOM.x1 - 0.8, 2.1, VROOM.cz) };
  if (gameMode) {
    const left = TOKENS.filter((t) => !myFound.has(t.id));
    if (!left.length) return { text: '<b>All 5 tokens found</b> · <kbd>G</kbd> leaves Game mode', target: null };
    const t = left.find((x) => x.room === rk);
    if (t) return { text: '<b>This room\'s gold token</b> · click it, answer its question', target: tokenObjs[t.id].grp.position.clone() };
    return { text: `<b>Next token</b> · ${esc(roomLabel(left[0].room))} · ${left.length} left`, target: doorTarget(left[0].room) };
  }
  if (!vaultOpen && myFound.size >= TOKENS.length) return { text: '<b>All 5 tokens</b> · click the Vault on the Overview\'s back wall', target: rk === 'lobby' ? new THREE.Vector3(VAULT_AT.x + 0.7, 2.1, VAULT_AT.z) : doorTarget('lobby') };
  if (myItems.size >= ITEMS.length && !bossWon) return { text: '<b>Final Boss unlocked</b> · press <kbd>F</kbd>', target: null };
  if (rk && ROOMS[rk]) {
    const exs = EXHIBITS.filter((e) => e.room === rk && !e.station && exPos(e)), unseen = rk === 'lobby' ? [] : exs.filter((e) => !seenExhibits.has(e.id) && !e.centerpiece); // the Overview's panels aren't worth a hint: point on into the museum
    if (unseen.length) { const n = nearestTo(unseen.map((e) => [e, exPos(e)])); return { text: `<b>Click what glows</b> · ${exs.length - unseen.length} of ${exs.length} opened here`, target: n[1] }; }
    const cp = exs.find((e) => e.centerpiece);
    if (cp && TESTS[rk] && testBest[rk] == null) return { text: '<b>Room test</b> · click the centerpiece · 5 questions', target: exPos(cp) };
    if (TOUR_ROOMS.includes(rk) && !seenExhibits.has(cp?.id)) return { text: '<b>Guided tour</b> · press <kbd>Space</kbd>', target: null };
    const it = rk !== 'lobby' && ITEMS.find((i) => i.room === rk && !myItems.has(i.id)); // (in the Overview: just point on to Room 1)
    if (it) return { text: '<b>Something is hidden here</b> · a small floating 1920s object · check the corners', target: null };
    if (rk === 'ref') return { text: '<b>Final Room</b> · take the final test · read the EQ answers · download the PDFs', target: null };
    const next = HINT_ROUTE[HINT_ROUTE.indexOf(rk) + 1];
    if (next) return { text: `<b>Next</b> · ${esc(roomLabel(next))}`, target: doorTarget(next) };
  }
  return { text: '<b>Try Game mode</b> · <kbd>G</kbd> · find 5 gold tokens', target: null };
}
const hintV = new THREE.Vector3();
function placeHintPin() {
  const el = $('#hintpin'); if (!hintTarget) { el.style.display = 'none'; return; }
  hintV.copy(hintTarget).project(camera); const behind = hintV.z > 1, on = !behind && Math.abs(hintV.x) < 0.9 && Math.abs(hintV.y) < 0.85;
  el.style.display = 'block'; el.classList.toggle('edge', !on);
  if (on) { el.style.left = ((hintV.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - hintV.y) / 2 * innerHeight) + 'px'; el.style.setProperty('--rot', '90deg'); return; }
  let x = hintV.x, y = hintV.y; if (behind) { x = -x; y = -y; } const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m;
  el.style.left = ((x * 0.44 + 0.5) * innerWidth) + 'px'; el.style.top = ((-y * 0.4 + 0.5) * innerHeight) + 'px'; el.style.setProperty('--rot', Math.atan2(-y, x) + 'rad');
}

// ═════════════════════════ JOIN ═════════════════════════
const pv = {};
function setupJoin() {
  // returning visitors keep the bean they entered with last time; first-timers get a random color + hat
  let look = null; try { look = JSON.parse(localStorage.getItem('rs_look') || 'null'); } catch (e) { }
  // joined before looks were saved (a name is stored but no look): keep the gold fedora they always started with
  try { if (!look && localStorage.getItem('rs_name')) look = { color: COLORS[0], hat: 'fedora' }; } catch (e) { }
  me.color = COLORS.includes(look?.color) ? look.color : COLORS[Math.floor(Math.random() * COLORS.length)];
  me.hat = HATS.includes(look?.hat) ? look.hat : HATS[Math.floor(Math.random() * HATS.length)];
  me.gold = vaultOpen && (look?.gold ?? true); if (me.gold) me.hat = 'fedora'; // the Vault's prize: worn unless they picked another hat
  const sw = $('#swatches'); sw.innerHTML = COLORS.map((c) => `<button type="button" style="--c:${c}" data-c="${c}" class="${c === me.color ? 'on' : ''}" aria-label="color"></button>`).join('');
  sw.querySelectorAll('button').forEach((b) => b.onclick = () => { sw.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); me.color = b.dataset.c; drawPreview(); });
  const hs = $('#hats'); hs.innerHTML = HATS.map((h) => `<button type="button" data-h="${h}" class="${h === me.hat && !me.gold ? 'on' : ''}">${h === 'flatcap' ? 'Flat cap' : h[0].toUpperCase() + h.slice(1)}</button>`).join('')
    + (vaultOpen ? `<button type="button" data-h="gold" class="goldhat${me.gold ? ' on' : ''}" title="The Vault's prize">Golden fedora</button>` : '');
  hs.querySelectorAll('button').forEach((b) => b.onclick = () => { hs.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); me.gold = b.dataset.h === 'gold'; me.hat = me.gold ? 'fedora' : b.dataset.h; drawPreview(); });
  $('#bean-info').onclick = (e) => { e.preventDefault(); $('#bean-info').classList.toggle('on'); };
  const allowed = (CFG.allowedNames || []).filter(Boolean);
  if (allowed.length) $('#name').outerHTML = `<select id="name">${allowed.map((n) => `<option>${esc(n)}</option>`).join('')}</select>`;
  try { const n = localStorage.getItem('rs_name'); if (n && $('#name').tagName === 'INPUT') $('#name').value = n; } catch (e) { }
  $('#join-form').onsubmit = (e) => { e.preventDefault(); if (!ready) return; const n = $('#name').value.trim().replace(/[^A-Za-z0-9 .'\-]/g, '').slice(0, 14);
    if (!n) { $('#name-err').textContent = 'Type your first name to enter.'; $('#name').focus(); return; }
    me.name = n; try { localStorage.setItem('rs_name', n); localStorage.setItem('rs_look', JSON.stringify({ color: me.color, hat: me.hat, gold: !!me.gold })); } catch (er) { } join(); };
  $('#name').addEventListener?.('input', () => { $('#name-err').textContent = ''; });
  $('#edit-bean').onclick = () => { const open = $('#custom').classList.toggle('open'); $('#edit-bean').classList.toggle('on', open); };
  pv.r = new THREE.WebGLRenderer({ canvas: $('#preview'), alpha: true, antialias: true }); pv.r.setPixelRatio(Math.min(devicePixelRatio, 2)); pv.r.setSize(160, 200, false); pv.r.toneMapping = THREE.ACESFilmicToneMapping; pv.r.outputColorSpace = THREE.SRGBColorSpace;
  pv.s = new THREE.Scene(); pv.c = new THREE.PerspectiveCamera(30, 0.8, 0.1, 20); pv.c.position.set(0, 1.25, 4.2); pv.c.lookAt(0, 0.95, 0);
  pv.s.add(new THREE.HemisphereLight(0xfff0d8, 0x302010, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 3, 3); pv.s.add(dl);
  drawPreview(); const loop = () => { if (joined) return; requestAnimationFrame(loop); if (pv.bean) pv.bean.rotation.y = Math.PI + Math.sin(performance.now() / 900) * 0.6; if (scene.environment && !pv.s.environment) pv.s.environment = scene.environment; pv.r.render(pv.s, pv.c); }; loop();
}
function drawPreview() { if (!pv.s) return; if (pv.bean) pv.s.remove(pv.bean); pv.bean = makeBean(me.color, me.hat, '', !!me.gold); pv.s.add(pv.bean); }
function join() {
  goLandscape(); joined = true; $('#landing').classList.add('gone'); $('#hud').classList.add('show'); initSound(); $('#snd b').textContent = SND.on ? 'on' : 'off';
  if (db) { myRef = db.ref('players/' + uid); myRef.onDisconnect().remove(); lastSent.t = 0; }
  updateHud(); player.room = null;
  showIntro();
}
// Every time someone enters (first visit or not): a two-page guide - 1. the controls, drawn (keys, mouse, glowing frame, the x;
// thumb stick / drag / tap on touch), 2. the two games (Game mode -> the Vault, 8 items -> the Final Boss). "Next" (or Enter / Space)
// moves on; "Enter the museum", Esc, Q or a click off the card closes it and locks the mouse.
let introDone = false;
function showIntro() {
  introDone = false;
  introPage(0); setTimeout(() => $('#controls').classList.add('show'), 450);
}
function introPage(n) {
  document.querySelectorAll('#controls .ipage').forEach((p, i) => p.classList.toggle('on', i === n));
  document.querySelectorAll('#controls .isteps b').forEach((b, i) => b.classList.toggle('on', i === n));
}
$('#i-next').addEventListener('click', () => introPage(1));
document.querySelectorAll('#controls .isteps b').forEach((b, i) => b.addEventListener('click', () => introPage(i)));
// the landing page's numbers and Works Cited come straight from content.js
(() => {
  const ex = EXHIBITS.filter((e) => !e.station), n = { rooms: Object.values(ROOMS).filter((r) => !r.hidden && !r.arena && !r.vault).length, exhibits: ex.length, narrated: ex.filter((e) => e.audio).length,
    questions: Object.values(TESTS).reduce((a, t) => a + t.length, 0) + TOKENS.length, sources: BIBLIOGRAPHY.length, centerpieces: ex.filter((e) => e.centerpiece).length, films: ex.filter((e) => e.video).length };
  document.querySelectorAll('#landing [data-n]').forEach((b) => { if (n[b.dataset.n] != null) b.textContent = n[b.dataset.n]; });
  $('#cites').innerHTML = BIBLIOGRAPHY.map((b) => `<li>${esc(b).replace(/\*([^*]+)\*/g, '<i>$1</i>')}</li>`).join('');
  $('#credits').innerHTML = MEDIA_CREDITS.map((c) => `<li>${esc(c)}</li>`).join('');
})();
$('#to-top').addEventListener('click', (e) => { e.preventDefault(); $('#landing').scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => $('#name').focus?.({ preventScroll: true }), 500); });
if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches) enableTouch();
function dismissControls() {
  if (!$('#controls').classList.contains('show')) return; $('#controls').classList.remove('show'); introDone = true; lock(() => lookHint(true));
  if (myItems.size < ITEMS.length) setTimeout(() => { $('#inv').classList.add('peek'); setTimeout(() => $('#inv').classList.remove('peek'), 6000); }, 8000); // once the first banner has tucked away: what the 8 boxes are for
}
$('#controls').addEventListener('click', (e) => { if (e.target.id === 'got-it' || !e.target.closest('.card')) dismissControls(); });
addEventListener('keydown', (e) => {
  if (!$('#controls').classList.contains('show') || !['Enter', 'Escape', 'Space', 'NumpadEnter', 'KeyQ'].includes(e.code)) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape' && e.code !== 'KeyQ' && $('#controls .ipage.on')?.dataset.p === '0') introPage(1); else dismissControls();
}, true);

// ═════════════════════════ BOOT ═════════════════════════
(async function boot() {
  await buildWorld();
  teleport('lobby');
  setupJoin();
  initNet();
  await new Promise((r) => { const chk = () => (loadDone >= loadTotal && scene.environment ? r() : setTimeout(chk, 100)); chk(); setTimeout(r, 12000); });
  patchTree(scene);
  scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if ('envMapIntensity' in m && !m.userData.envDim) { m.envMapIntensity *= 0.36; m.userData.envDim = true; } m.dithering = true; }); });
  renderer.getDrawingBufferSize(FRES.value);
  setupLightPool();
  renderer.compile(scene, camera);
  setupCulling();
  drawDock(); setHp(HP_MAX); updateVault();
  ready = true; $('#enter-btn').disabled = false; $('#enter-btn').firstChild.textContent = 'Enter the museum';
  setTimeout(() => renderItemIcons().then(drawDock), 300);
  frame();
  window.__museum = { giveHint, pickHint, SND, narr, narrGain: () => narrOut?.gain.value, teleport, player, cull, itemObjs, collectItem, boss, startBoss, throwItem, bossHit, myFound, openVault, updateVault, vaultUnlock, enterVault, leaveVault, advance: (sec) => { let t = clock.elapsedTime; for (let i = 0; i < sec * 30; i++) { t += 1 / 30; animated.forEach((f) => f(t, 1 / 30)); } }, hitPlayer, gotHit, others, scene, camera, renderer, updateCulling, upsertOther, lightPool, lightSrc, openExhibit, EXHIBITS, setGameMode, joinAs: (n) => { me.name = n; join(); }, at: (x, z, yaw = player.yaw, pitch = 0) => { player.x = x; player.z = z; player.yaw = yaw; player.pitch = pitch; } };
})();
