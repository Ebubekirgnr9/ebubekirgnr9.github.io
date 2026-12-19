import * as THREE from './lib/three.module.js';

/* =====================================================================
   FATİH OLSAYDIN? — 1453 kuşatma fizik prototipi
   - Sur: blok tabanlı (her blok kırılabilir), enerji temelli hasar + nüfuz
   - Gülle: yerçekimi + kuadratik hava direnci
   - Yapısal stabilite: desteksiz bloklar çöker
   ===================================================================== */

const S = 1.25;                  // blok kenarı (m)
const G = 9.81, RHO_AIR = 1.2, CD = 0.47;
const NX0 = 128, GY = 32, GZ = 40;
const MOAT_Z0 = 23.75, MOAT_Z1 = 43.75, WATER_Y = -3.4, MOAT_BOTTOM = -5;
const SIEGE_DAYS = 53, SHOTS_PER_DAY = 8;
const CANNON_Z = 105;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rand = (a, b) => a + Math.random() * (b - a);
const D2R = Math.PI / 180;
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (matchMedia('(pointer:coarse)').matches && innerWidth < 900);

const MAT = {
  stone: { name: 'Taş',   rho: 2600, eff: 0.75, cost: 1, reloadMul: 1,   riskMul: 1,    col: 0x9c9486 },
  iron:  { name: 'Demir', rho: 7200, eff: 1.0,  cost: 2, reloadMul: 1.8, riskMul: 1.25, col: 0x2e2e33 }
};
const WEAPONS = {
  sahi: { label: 'Şahi Topu', kind: 'cannon', d: 0.76, rated: 40, pMin: 5, pMax: 60, pStep: 0.5, pDef: 28, pLabel: 'Barut (kg)',
          elMin: -2, elMax: 20, elDef: 2.4, eta0: 0.05, opt: 0.12, disp: 0.10, reload: 5, L: 8.5, br: 0.62 },
  orta: { label: 'Orta Top', kind: 'cannon', d: 0.42, rated: 12, pMin: 1, pMax: 20, pStep: 0.25, pDef: 7, pLabel: 'Barut (kg)',
          elMin: -2, elMax: 25, elDef: 2.4, eta0: 0.05, opt: 0.12, disp: 0.15, reload: 2.5, L: 4.6, br: 0.36 },
  manc: { label: 'Mancınık', kind: 'treb', d: 0.5, rated: 18, pMin: 1, pMax: 25, pStep: 0.5, pDef: 8, pLabel: 'Karşı ağırlık (t)',
          elMin: 15, elMax: 75, elDef: 45, disp: 0.6, reload: 5 }
};

/* ---------------- renderer / scene ---------------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 3000);

(function sky() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4f86c6'); gr.addColorStop(0.55, '#a9c9e2'); gr.addColorStop(0.85, '#e9dcc3'); gr.addColorStop(1, '#e9dcc3');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  scene.fog = new THREE.Fog(0xe0d4bb, 380, 1300);
})();

scene.add(new THREE.HemisphereLight(0xdfeaff, 0x7a6a4a, 1.15));
const sun = new THREE.DirectionalLight(0xfff0d0, 2.4);
sun.position.set(-70, 110, 170); sun.target.position.set(0, 0, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 60, bottom: -60, near: 10, far: 450 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);
let shadowDirty = true;

/* ---------------- textures ---------------- */
function noiseCanvas(sz, base, amp, grid) {
  const c = document.createElement('canvas'); c.width = c.height = sz; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, sz, sz);
  const id = g.getImageData(0, 0, sz, sz);
  for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * amp; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  g.putImageData(id, 0, 0);
  if (grid) { g.strokeStyle = 'rgba(30,20,10,.55)'; g.lineWidth = 2; g.strokeRect(1, 1, sz - 2, sz - 2); }
  return c;
}
const blockTex = new THREE.CanvasTexture(noiseCanvas(64, '#d8d8d8', 40, true));
blockTex.colorSpace = THREE.SRGBColorSpace; blockTex.anisotropy = 4;
const bandTex = (() => { // 4x4 blok: 3 sıra kireçtaşı, 1 sıra tuğla
  const sz = 256, c = document.createElement('canvas'); c.width = c.height = sz; const g = c.getContext('2d'); const b = sz / 4;
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const brick = r === 0; // canvas üstü = v=1 => 4. sıra
    const n = rand(-14, 14);
    g.fillStyle = brick ? `rgb(${158 + n},${77 + n},${52 + n})` : `rgb(${200 + n},${186 + n},${152 + n})`;
    g.fillRect(k * b, r * b, b, b);
    g.strokeStyle = 'rgba(40,28,16,.6)'; g.lineWidth = 2; g.strokeRect(k * b + 1, r * b + 1, b - 2, b - 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
})();
const groundTex = (() => {
  const t = new THREE.CanvasTexture(noiseCanvas(256, '#8c8658', 46, false));
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 90); t.anisotropy = 4; return t;
})();
function puffTexture(inner = 1, outer = 0) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(255,255,255,${inner})`); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, `rgba(255,255,255,${outer})`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const puffTex = puffTexture();

/* ---------------- ground, moat, static decor ---------------- */
const matGround = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xffffff });
function slab(x0, x1, z0, z1, top, thick, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, thick, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
}
slab(-1500, 1500, -700, MOAT_Z0, 0, 30, matGround);
slab(-1500, 1500, MOAT_Z0, MOAT_Z1, MOAT_BOTTOM, 30, new THREE.MeshLambertMaterial({ color: 0x6b5a3c }));
slab(-1500, 1500, MOAT_Z1, 900, 0, 30, matGround);
const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, MOAT_Z1 - MOAT_Z0), new THREE.MeshLambertMaterial({ color: 0x2f5f78, transparent: true, opacity: 0.88 }));
water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, (MOAT_Z0 + MOAT_Z1) / 2); scene.add(water);

function texturedBox(w, h, d, tex) { // her yüzde 4 blokluk döşeme
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const T = S * 4;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / T, uv.getY(i) * dims[f][1] / T); }
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex })); m.castShadow = m.receiveShadow = true; return m;
}
function staticWall(x0, x1, z0, z1, h) { const m = texturedBox(x1 - x0, h, z1 - z0, bandTex); m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); scene.add(m); return m; }
for (const [a, b] of [[50, 520], [-520, -50]]) {
  staticWall(a, b, 0, 5, 11.25);         // iç sur
  staticWall(a, b, 18.75, 21.25, 8.75);  // dış sur
  const dir = a > 0 ? 1 : -1;
  for (let k = 0; k < 8; k++) { // iç sur kuleleri
    const cx = dir * (50 + 28 + k * 56);
    staticWall(cx - 3.75, cx + 3.75, 0, 11, 13.75);
  }
  for (let k = 0; k < 8; k++) { const cx = dir * (50 + 55 + k * 56); staticWall(cx - 2.5, cx + 2.5, 18.75, 23.75, 10); }
}

// şehir (surun arkası)
(function city() {
  const n = 220, body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
  const roof = new THREE.InstancedMesh(new THREE.ConeGeometry(0.75, 0.6, 4).rotateY(Math.PI / 4), new THREE.MeshLambertMaterial({ color: 0xb2543a }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const w = rand(6, 14), h = rand(5, 12), d = rand(6, 14), x = rand(-320, 320), z = rand(-300, -14);
    m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(w, h, d)); body.setMatrixAt(i, m);
    c.setHSL(rand(0.06, 0.1), 0.25, rand(0.6, 0.78)); body.setColorAt(i, c);
    m.compose(new THREE.Vector3(x, h + 0.3 * w * 0.5 * 0.9, z), q, new THREE.Vector3(w * 1.35, w * 0.9 * 1.0, d * 1.35)); roof.setMatrixAt(i, m);
  }
  body.castShadow = body.receiveShadow = true; scene.add(body, roof);
  // Ayasofya silueti
  const hs = new THREE.Group(); const stone = new THREE.MeshLambertMaterial({ color: 0xd9c7a3 });
  const main = new THREE.Mesh(new THREE.BoxGeometry(70, 30, 62), stone); main.position.y = 15; hs.add(main);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(19, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x8e9aa0 })); dome.position.y = 30; hs.add(dome);
  for (const [sx, sz] of [[-40, -34], [40, -34], [-40, 34], [40, 34]]) { const mn = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 62, 12), stone); mn.position.set(sx, 31, sz); const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 8, 12), new THREE.MeshLambertMaterial({ color: 0x73808a })); cap.position.set(sx, 66, sz); hs.add(mn, cap); }
  hs.position.set(-40, 0, -260); scene.add(hs);
})();

// Osmanlı ordugâhı
(function camp() {
  const tent = new THREE.ConeGeometry(3.2, 3.8, 8); const mt = new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }), mr = new THREE.MeshLambertMaterial({ color: 0xa8362b });
  for (let i = 0; i < 22; i++) { const t = new THREE.Mesh(tent, i % 4 === 0 ? mr : mt); t.position.set(rand(-90, 90), 1.9, rand(CANNON_Z + 22, CANNON_Z + 90)); t.castShadow = true; scene.add(t); }
  const fc = document.createElement('canvas'); fc.width = 128; fc.height = 80; const g = fc.getContext('2d');
  g.fillStyle = '#b3261e'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#fff'; g.beginPath(); g.arc(58, 40, 22, 0, 7); g.fill(); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(66, 40, 18, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(86, 40, 6, 0, 7); g.fill();
  const flagMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), side: THREE.DoubleSide });
  for (const x of [-18, 18, -55, 55]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 10, 6), new THREE.MeshLambertMaterial({ color: 0x4b3a28 })); pole.position.set(x, 5, CANNON_Z + 8); scene.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3), flagMat); fl.position.set(x + 2.5, 8.4, CANNON_Z + 8); scene.add(fl);
  }
})();

/* ---------------- destructible wall ---------------- */
const gi = (ix, iy, iz) => ((ix + NX0) * GY + iy) * GZ + iz;
const grid = new Int32Array(NX0 * 2 * GY * GZ).fill(-1);
function cellId(ix, iy, iz) { if (ix < -NX0 || ix >= NX0 || iy < 0 || iy >= GY || iz < 0 || iz >= GZ) return -1; return grid[gi(ix, iy, iz)]; }

const STR = { core: 1.9e6, face: 1.4e6, tower: 1.5e6, outer: 1.0e6 };
const BL = { ix: [], iy: [], iz: [], str: [], col: [], top: [] };
(function buildWall() {
  const seen = new Set();
  function add(ix, iy, iz, str, top) {
    if (iy === top && (ix & 1)) return;           // mazgal boşlukları
    const k = gi(ix, iy, iz); if (seen.has(k)) return; seen.add(k);
    let f = 1; if (iy === top) f = 0.15; else if (iy === top - 1) f = 0.5;
    const brick = iy % 4 === 3, j = rand(-0.07, 0.07);
    BL.ix.push(ix); BL.iy.push(iy); BL.iz.push(iz); BL.str.push(str * f); BL.top.push(top);
    BL.col.push(brick ? [0.62 + j, 0.32 + j, 0.22 + j] : [0.80 + j, 0.74 + j, 0.62 + j]);
  }
  // iç sur: 80 blok genişlik, 9 sıra, 4 blok kalınlık
  for (let ix = -40; ix < 40; ix++) for (let iy = 0; iy <= 8; iy++) for (let iz = 0; iz < 4; iz++) {
    if (iy === 8 && iz < 2) continue;
    add(ix, iy, iz, (iz === 1 || iz === 2) ? STR.core : STR.face, 8);
  }
  for (const c of [-28, 0, 28]) for (let ix = c - 3; ix < c + 3; ix++) {
    for (let iy = 0; iy <= 10; iy++) for (let iz = 4; iz <= 8; iz++) add(ix, iy, iz, STR.tower, 10);
    for (let iy = 9; iy <= 10; iy++) for (let iz = 0; iz < 4; iz++) add(ix, iy, iz, STR.tower, 10);
  }
  // dış sur: 2 blok kalınlık, 7 sıra
  for (let ix = -40; ix < 40; ix++) for (let iy = 0; iy <= 6; iy++) for (let iz = 15; iz <= 16; iz++) {
    if (iy === 6 && iz === 15) continue;
    add(ix, iy, iz, STR.outer, 6);
  }
  for (const c of [-14, 14]) for (let ix = c - 2; ix < c + 2; ix++) for (let iy = 0; iy <= 7; iy++) for (let iz = 17; iz <= 18; iz++) add(ix, iy, iz, STR.outer * 1.05, 7);
})();
const N = BL.ix.length;
const bix = Int16Array.from(BL.ix), biy = Int16Array.from(BL.iy), biz = Int16Array.from(BL.iz);
const str0 = Float32Array.from(BL.str), strength = Float32Array.from(BL.str);
const hp = new Float32Array(N).fill(1), alive = new Uint8Array(N).fill(1), isPal = new Uint8Array(N);
const baseCol = new Float32Array(N * 3); BL.col.forEach((c, i) => baseCol.set(c, i * 3));
const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
const rows = Array.from({ length: GY }, () => []);
const colCount = new Int32Array(NX0 * 2);
for (let i = 0; i < N; i++) {
  px[i] = (bix[i] + 0.5) * S; py[i] = (biy[i] + 0.5) * S; pz[i] = (biz[i] + 0.5) * S;
  grid[gi(bix[i], biy[i], biz[i])] = i; rows[biy[i]].push(i); if (biy[i] <= 1) colCount[bix[i] + NX0]++;
}
const blockGeo = new THREE.BoxGeometry(S * 0.985, S * 0.985, S * 0.985);
const wallMat = new THREE.MeshLambertMaterial({ map: blockTex });
const wall = new THREE.InstancedMesh(blockGeo, wallMat, N);
wall.instanceMatrix.setUsage(THREE.DynamicDrawUsage); wall.frustumCulled = false; wall.castShadow = wall.receiveShadow = true;
scene.add(wall);
const _M = new THREE.Matrix4(), _ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _C = new THREE.Color();
function blockColor(i, out = _C) {
  const f = 0.42 + 0.58 * hp[i]; const b = i * 3;
  if (isPal[i]) return out.setRGB(0.42 * f + 0.1, 0.28 * f + 0.07, 0.15 * f + 0.04, THREE.SRGBColorSpace);
  return out.setRGB(baseCol[b] * f, baseCol[b + 1] * f, baseCol[b + 2] * f, THREE.SRGBColorSpace);
}
for (let i = 0; i < N; i++) { _M.makeTranslation(px[i], py[i], pz[i]); wall.setMatrixAt(i, _M); wall.setColorAt(i, blockColor(i)); }
let totalBlocks = N, aliveCount = N;
const wallState = { mat: false, col: false };

/* ---------------- debris (kopan parçalar) ---------------- */
const DCAP = isMobile ? 2200 : 4000;
const debris = new THREE.InstancedMesh(blockGeo, new THREE.MeshLambertMaterial({ map: blockTex }), DCAP);
debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage); debris.frustumCulled = false; debris.castShadow = debris.receiveShadow = true;
for (let i = 0; i < DCAP; i++) { debris.setMatrixAt(i, _ZERO); debris.setColorAt(i, _C.setRGB(1, 1, 1)); }
scene.add(debris);
const dp = new Float32Array(DCAP * 3), dv = new Float32Array(DCAP * 3), dr = new Float32Array(DCAP * 3), dw = new Float32Array(DCAP * 3);
const dDelay = new Float32Array(DCAP), dState = new Uint8Array(DCAP); // 0 boş 1 hareketli/bekleyen 2 yatay
let dRing = 0, dUsed = 0;
const RUB_X0 = -80, RUB_W = 160, RUB_Z0 = -30, RUB_D = 90;
const rubble = new Float32Array(Math.ceil(RUB_W / S) * Math.ceil(RUB_D / S));
const rubIdx = (x, z) => { const cx = Math.floor((x - RUB_X0) / S), cz = Math.floor((z - RUB_Z0) / S); if (cx < 0 || cz < 0 || cx >= Math.ceil(RUB_W / S) || cz >= Math.ceil(RUB_D / S)) return -1; return cz * Math.ceil(RUB_W / S) + cx; };
const groundAt = (x, z) => (z > MOAT_Z0 && z < MOAT_Z1) ? WATER_Y : 0;
const _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _P = new THREE.Vector3(), _SC = new THREE.Vector3(1, 1, 1);
function writeDebris(i) { _E.set(dr[i * 3], dr[i * 3 + 1], dr[i * 3 + 2]); _Q.setFromEuler(_E); _P.set(dp[i * 3], dp[i * 3 + 1], dp[i * 3 + 2]); _M.compose(_P, _Q, _SC); debris.setMatrixAt(i, _M); }
function spawnDebris(id, vx, vy, vz, delay) {
  const i = dRing; dRing = (dRing + 1) % DCAP; dUsed = Math.max(dUsed, i + 1);
  dp[i * 3] = px[id]; dp[i * 3 + 1] = py[id]; dp[i * 3 + 2] = pz[id];
  dv[i * 3] = vx; dv[i * 3 + 1] = vy; dv[i * 3 + 2] = vz;
  dr[i * 3] = dr[i * 3 + 1] = dr[i * 3 + 2] = 0;
  const sp = Math.hypot(vx, vy, vz) * 0.5 + 1; dw[i * 3] = rand(-sp, sp); dw[i * 3 + 1] = rand(-sp, sp); dw[i * 3 + 2] = rand(-sp, sp);
  dDelay[i] = delay; dState[i] = 1; writeDebris(i); debris.setColorAt(i, blockColor(id)); debris.instanceColor.needsUpdate = true; debris.instanceMatrix.needsUpdate = true;
}
function topAt(x, z) { const ix = Math.floor(x / S), iz = Math.floor(z / S); for (let iy = GY - 1; iy >= 0; iy--) if (cellId(ix, iy, iz) >= 0) return (iy + 1) * S; return -1e9; }
function updateDebris(dt) {
  let moved = false;
  for (let i = 0; i < dUsed; i++) {
    if (dState[i] !== 1) continue;
    if (dDelay[i] > 0) { dDelay[i] -= dt; continue; }
    moved = true; const b = i * 3;
    dv[b + 1] -= G * dt;
    dp[b] += dv[b] * dt; dp[b + 1] += dv[b + 1] * dt; dp[b + 2] += dv[b + 2] * dt;
    dr[b] += dw[b] * dt; dr[b + 1] += dw[b + 1] * dt; dr[b + 2] += dw[b + 2] * dt;
    const x = dp[b], z = dp[b + 2];
    const ri = rubIdx(x, z); let floor = (z > MOAT_Z0 && z < MOAT_Z1) ? MOAT_BOTTOM : 0; if (ri >= 0 && !(z > MOAT_Z0 && z < MOAT_Z1)) floor += rubble[ri];
    const tp = topAt(x, z); const onBlock = tp > floor; if (onBlock) floor = tp;
    floor += S * 0.5;
    if (dp[b + 1] < floor) {
      dp[b + 1] = floor;
      if (dv[b + 1] < -2.8) { dv[b + 1] = -dv[b + 1] * 0.28; dv[b] *= 0.55; dv[b + 2] *= 0.55; for (let k = 0; k < 3; k++) dw[b + k] *= 0.5; }
      else { dState[i] = 2; dr[b] = rand(-0.12, 0.12); dr[b + 2] = rand(-0.12, 0.12); if (!onBlock && ri >= 0) rubble[ri] = Math.min(S * 3, rubble[ri] + S * 0.55); }
    }
    writeDebris(i);
  }
  if (moved) { debris.instanceMatrix.needsUpdate = true; shadowDirty = true; }
  return moved;
}

/* ---------------- effects (toz, duman, flaş) ---------------- */
const PUFFS = 90, puffs = [];
for (let i = 0; i < PUFFS; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
  sp.visible = false; scene.add(sp); puffs.push({ sp, life: 0, max: 1, v: new THREE.Vector3(), s0: 1, s1: 3, o: 0.6 });
}
let puffI = 0;
function puff(pos, vel, s0, s1, life, color, opacity = 0.6) {
  const p = puffs[puffI]; puffI = (puffI + 1) % PUFFS;
  p.sp.position.copy(pos); p.v.copy(vel); p.s0 = s0; p.s1 = s1; p.life = p.max = life; p.o = opacity; p.sp.material.color.setHex(color); p.sp.visible = true;
}
const _V = new THREE.Vector3();
function dust(pos, n, size, color = 0xb9ab8f, spread = 3) { for (let i = 0; i < n; i++) puff(pos, _V.set(rand(-spread, spread), rand(0.5, spread * 1.3), rand(-spread, spread)), size * 0.5, size * rand(1.2, 2), rand(1, 2.2), color, 0.5); }
function updateEffects(dt) {
  for (const p of puffs) {
    if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.sp.visible = false; continue; }
    const t = 1 - p.life / p.max; p.sp.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - 1.6 * dt);
    const s = p.s0 + (p.s1 - p.s0) * Math.sqrt(t); p.sp.scale.set(s, s, 1); p.sp.material.opacity = p.o * (1 - t) * Math.min(1, t * 8);
  }
}
const flash = new THREE.PointLight(0xffa850, 0, 90, 1.6); scene.add(flash);
let flashT = 0;

/* ---------------- audio ---------------- */
let actx = null, muted = false;
function ensureAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (actx && actx.state === 'suspended') actx.resume(); }
function noiseBuf(sec) { const b = actx.createBuffer(1, actx.sampleRate * sec, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function sfx(kind, vol = 1, delay = 0) {
  if (!actx || muted) return; const t0 = actx.currentTime + delay;
  const src = actx.createBufferSource(); src.buffer = noiseBuf(kind === 'boom' ? 2 : 1.2);
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; const g = actx.createGain();
  if (kind === 'boom') { f.frequency.setValueAtTime(1400, t0); f.frequency.exponentialRampToValueAtTime(60, t0 + 1.4); g.gain.setValueAtTime(1.2 * vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.8);
    const o = actx.createOscillator(); o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + 0.7); const og = actx.createGain(); og.gain.setValueAtTime(1.0 * vol, t0); og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9); o.connect(og).connect(actx.destination); o.start(t0); o.stop(t0 + 1); }
  else { f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(70, t0 + 0.9); g.gain.setValueAtTime(0.9 * vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.1); }
  src.connect(f).connect(g).connect(actx.destination); src.start(t0);
}

/* ---------------- weapon models ---------------- */
const root = new THREE.Group(); scene.add(root);
const woodM = new THREE.MeshLambertMaterial({ color: 0x6a4a2a }), bronzeM = new THREE.MeshLambertMaterial({ color: 0x8a6a35 }), ironM = new THREE.MeshLambertMaterial({ color: 0x3a3a3e });
const models = {};
function box(w, h, d, m, x, y, z, parent) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
function buildCannon(w) {
  const g = new THREE.Group(); const pivot = new THREE.Group(); pivot.position.set(0, 1.7, 0); g.add(pivot);
  const barrelG = new THREE.Group(); pivot.add(barrelG);
  const L = w.L, r = w.br;
  const geo = new THREE.CylinderGeometry(r * 0.82, r, L, 20).rotateX(-Math.PI / 2);
  const barrel = new THREE.Mesh(geo, bronzeM); barrel.position.z = -L * 0.35; barrel.castShadow = true; barrelG.add(barrel);
  for (let k = 0; k < 4; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r * (1 - 0.18 * (k / 3)) * 1.03, 0.07, 8, 20), ironM); ring.position.z = -L * 0.35 + L * (0.4 - k * 0.27); barrelG.add(ring); }
  const bore = new THREE.Mesh(new THREE.CircleGeometry(r * 0.62, 20), new THREE.MeshBasicMaterial({ color: 0x050505 })); bore.position.z = -L * 0.85 - 0.01; bore.rotation.y = Math.PI; barrelG.add(bore);
  box(r * 2.6, 0.5, L * 0.5, woodM, 0, 0.35, -L * 0.1, g); // yatak
  box(r * 2.9, 0.35, L * 0.9, woodM, 0, 0.0, -L * 0.2, g);
  for (const sx of [-1, 1]) box(0.5, 1.5, L * 0.5, woodM, sx * r * 1.25, 1.0, -L * 0.1, g);
  const base = box(r * 5, 0.25, L * 1.3, new THREE.MeshLambertMaterial({ color: 0x5a4a35 }), 0, 0.12, -L * 0.2, g);
  g.userData = { pivot, barrelG, muzzleLocal: new THREE.Vector3(0, 0, -L * 0.85), recoilBase: 0 };
  return g;
}
function buildTreb() {
  const g = new THREE.Group(); const pivot = new THREE.Group(); pivot.position.set(0, 6.5, 0); g.add(pivot);
  for (const sx of [-1, 1]) { // A-çerçeve
    box(0.5, 8.2, 0.5, woodM, sx * 2.4, 3.5, 1.7, g).rotation.x = -0.28; box(0.5, 8.2, 0.5, woodM, sx * 2.4, 3.5, -1.7, g).rotation.x = 0.28;
    box(0.6, 0.6, 7.5, woodM, sx * 2.4, 0.3, 0, g);
  }
  box(5.6, 0.45, 0.45, ironM, 0, 6.5, 0, g);
  const arm = new THREE.Group(); pivot.add(arm);
  const longArm = box(0.45, 7.2, 0.45, woodM, 0, 3.5, 0, arm); const shortArm = box(0.45, 2.6, 0.45, woodM, 0, -1.2, 0, arm);
  const cw = box(2.4, 2.2, 2.6, new THREE.MeshLambertMaterial({ color: 0x7c7466 }), 0, -2.9, 0, arm);
  const sling = box(0.18, 0.18, 0.18, ironM, 0, 7.1, 0, arm);
  g.userData = { pivot, arm, muzzleLocal: new THREE.Vector3(0, 9.0 - 6.5, -6.5), restAngle: 2.9, fireAngle: 0.25 };
  arm.rotation.x = -g.userData.restAngle; g.userData.armAngle = g.userData.restAngle;
  return g;
}
models.sahi = buildCannon(WEAPONS.sahi); models.orta = buildCannon(WEAPONS.orta); models.manc = buildTreb();
for (const k in models) { models[k].visible = false; root.add(models[k]); }

/* ---------------- game state ---------------- */
const state = {
  weapon: 'sahi', mat: 'stone', x: 0, az: 0, view: 'aim', autoView: true, returnT: 0,
  day: 1, shotsLeft: SHOTS_PER_DAY, shots: 0, reload: 0, over: false, started: false,
  cur: { sahi: { p: WEAPONS.sahi.pDef, el: WEAPONS.sahi.elDef }, orta: { p: WEAPONS.orta.pDef, el: WEAPONS.orta.elDef }, manc: { p: WEAPONS.manc.pDef, el: WEAPONS.manc.elDef } },
  preview: true, previewDirty: true
};
const W = () => WEAPONS[state.weapon];
const cur = () => state.cur[state.weapon];

function ballOf(w, matKey) { const r = w.d / 2; return { r, m: MAT[matKey].rho * 4 / 3 * Math.PI * r ** 3 }; }
function computeLaunch() {
  const w = W(), mt = MAT[state.mat], { r, m } = ballOf(w, state.mat), power = cur().p; let E, v0;
  if (w.kind === 'cannon') { const ratio = power / m, eta = w.eta0 / (1 + Math.pow(ratio / w.opt, 1.5)); E = eta * 3e6 * power; }
  else E = power * 1000 * G * 4 * 0.33;
  v0 = Math.sqrt(2 * E / m);
  const rr = power / w.rated; const risk = clamp(((rr > 1 ? (rr - 1) * 0.8 : 0) + 0.012 * rr * rr) * mt.riskMul, 0, 0.97);
  return { r, m, E, v0, risk, eff: mt.eff, cost: mt.cost, reload: w.reload * mt.reloadMul };
}
function aimDir(az, el, out = new THREE.Vector3()) { const a = az * D2R, e = el * D2R; return out.set(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)); }
function muzzleWorld() {
  const m = models[state.weapon], w = W(); root.position.set(state.x, 0, CANNON_Z); root.rotation.y = -state.az * D2R;
  if (w.kind === 'cannon') m.userData.pivot.rotation.x = cur().el * D2R;
  root.updateMatrixWorld(true);
  const o = m.userData.pivot; return o.localToWorld(m.userData.muzzleLocal.clone());
}

/* ---------------- flight physics ---------------- */
function hitTest(q) {
  if (q.y <= groundAt(q.x, q.z)) return -2;
  const id = cellId(Math.floor(q.x / S), Math.floor(q.y / S), Math.floor(q.z / S)); if (id >= 0) return id;
  if (Math.abs(q.x) >= 50) { if (q.z >= 0 && q.z < 5 && q.y < 11.25) return -3; if (q.z >= 18.75 && q.z < 21.25 && q.y < 8.75) return -3; }
  return -1;
}
function stepBall(b, dt) {
  const sp = b.v.length(), k = 0.5 * RHO_AIR * CD * Math.PI * b.r * b.r / b.m;
  b.v.y -= G * dt; const f = Math.max(0, 1 - k * sp * dt); b.v.multiplyScalar(f); b.p.addScaledVector(b.v, dt);
}
const _probe = new THREE.Vector3();
function probe(b) { const sp = b.v.length(); if (sp < 1e-3) return -1; _probe.copy(b.p).addScaledVector(b.v, b.r * 0.9 / sp); return hitTest(_probe); }

// önizleme
const PREV_N = 160, prevGeo = new THREE.BufferGeometry(); prevGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PREV_N * 3), 3));
const prevPts = new THREE.Points(prevGeo, new THREE.PointsMaterial({ color: 0xffe27a, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
prevPts.frustumCulled = false; scene.add(prevPts);
const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#ff5a3c'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); g.beginPath(); g.moveTo(32, 4); g.lineTo(32, 60); g.moveTo(4, 32); g.lineTo(60, 32); g.lineWidth = 3; g.stroke(); return new THREE.CanvasTexture(c); })();
const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, depthTest: false, transparent: true })); marker.renderOrder = 10; marker.visible = false; scene.add(marker);
let lastPreview = null;
function updatePreview() {
  state.previewDirty = false; const L = computeLaunch(), w = W();
  const b = { p: muzzleWorld(), v: aimDir(state.az, cur().el).multiplyScalar(L.v0), r: L.r, m: L.m };
  const pos = prevGeo.attributes.position.array; let n = 0, t = 0, nextDot = 0, hit = null; const dt = 1 / 240;
  for (let i = 0; i < 6000; i++) {
    if (t >= nextDot && n < PREV_N) { pos[n * 3] = b.p.x; pos[n * 3 + 1] = b.p.y; pos[n * 3 + 2] = b.p.z; n++; nextDot += 0.1; }
    const h = probe(b); if (h !== -1) { hit = { id: h, p: b.p.clone() }; break; }
    stepBall(b, dt); t += dt; if (b.p.z < -400 || b.p.y < -30) break;
  }
  prevGeo.setDrawRange(0, n); prevGeo.attributes.position.needsUpdate = true;
  lastPreview = { hit, t, L };
  prevPts.visible = marker.visible = state.preview && state.started && !state.over;
  if (hit) { marker.position.copy(hit.p); marker.position.z += 0.6; marker.scale.setScalar(3.2); } else marker.visible = false;
  updateInfo();
}

/* ---------------- impact / damage ---------------- */
function neighborsOf(id) { const ix = bix[id], iy = biy[id], iz = biz[id]; return [cellId(ix + 1, iy, iz), cellId(ix - 1, iy, iz), cellId(ix, iy + 1, iz), cellId(ix, iy - 1, iz), cellId(ix, iy, iz + 1), cellId(ix, iy, iz - 1)]; }
function setBlockVisual(id) { if (alive[id]) { _M.makeTranslation(px[id], py[id], pz[id]); wall.setMatrixAt(id, _M); wall.setColorAt(id, blockColor(id)); } else wall.setMatrixAt(id, _ZERO); wallState.mat = wallState.col = true; shadowDirty = true; }
function killBlock(id, vx, vy, vz, delay = 0) {
  if (!alive[id]) return; alive[id] = 0; grid[gi(bix[id], biy[id], biz[id])] = -1; aliveCount--; if (biy[id] <= 1) colCount[bix[id] + NX0]--;
  spawnDebris(id, vx, vy, vz, delay); wall.setMatrixAt(id, _ZERO); wallState.mat = true; shadowDirty = true;
}
function reviveBlock(id) { alive[id] = 1; hp[id] = 0.6; isPal[id] = 1; strength[id] = str0[id] * 0.25; grid[gi(bix[id], biy[id], biz[id])] = id; aliveCount++; if (biy[id] <= 1) colCount[bix[id] + NX0]++; setBlockVisual(id); }

const _dir = new THREE.Vector3(), _pos = new THREE.Vector3();
function blocksNear(p, rad, out) {
  out.length = 0; const x0 = Math.floor((p.x - rad) / S), x1 = Math.floor((p.x + rad) / S), y0 = Math.floor((p.y - rad) / S), y1 = Math.floor((p.y + rad) / S), z0 = Math.floor((p.z - rad) / S), z1 = Math.floor((p.z + rad) / S);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    const id = cellId(x, y, z); if (id < 0) continue;
    const cx = clamp(p.x, x * S, (x + 1) * S) - p.x, cy = clamp(p.y, y * S, (y + 1) * S) - p.y, cz = clamp(p.z, z * S, (z + 1) * S) - p.z;
    if (cx * cx + cy * cy + cz * cz <= rad * rad) out.push(id);
  } return out;
}
const _near = [];
// Gülle bir bloğa çarptı: enerji harcayarak ilerler. {E: artan enerji, p: çıkış noktası, hit: bloklar öldü mü}
function applyImpact(b, hitPos) {
  const E0 = 0.5 * b.m * b.v.lengthSq(); let E = E0; const eff = b.eff; const dir = _dir.copy(b.v).normalize(); _pos.copy(hitPos);
  const rad = b.r * 1.1 + 0.2; let empty = 0, killed = 0, hitAny = false; const killList = [];
  for (let step = 0; step < 36 && E > 3000; step++) {
    blocksNear(_pos, rad, _near);
    if (!_near.length) { if (hitAny && ++empty >= 2) break; _pos.addScaledVector(dir, S * 0.5); continue; }
    empty = 0; hitAny = true;
    for (let i = 0; i < _near.length; i++) {
      const id = _near[i]; const cap = hp[id] * strength[id] / eff; const take = Math.min(cap, E / (_near.length - i)); E -= take; hp[id] -= take * eff / strength[id];
      if (hp[id] <= 0.001) killList.push(id); else { const c = blockColor(id); wall.setColorAt(id, c); wallState.col = true; }
    }
    for (const id of killList) if (alive[id]) {
      killed++; const sp = rand(2, 7); killBlock(id, dir.x * sp + rand(-2, 2), dir.y * sp + rand(0.5, 3), dir.z * sp + rand(-2, 2));
      for (const n of neighborsOf(id)) if (n >= 0 && alive[n]) { hp[n] = Math.max(0.04, hp[n] - 0.07); wall.setColorAt(n, blockColor(n)); wallState.col = true; }
    }
    killList.length = 0; _pos.addScaledVector(dir, S * 0.5);
  }
  const fell = settle();
  return { E, E0, pos: _pos.clone(), dir: dir.clone(), killed, fell, exited: hitAny && E > E0 * 0.03 && empty >= 2 };
}
const stableBuf = new Uint8Array(N);
function settle() {
  stableBuf.fill(0); let fell = 0;
  for (let y = 0; y < GY; y++) {
    const row = rows[y]; if (!row.length) continue;
    for (const id of row) { if (!alive[id]) continue; if (y === 0) { stableBuf[id] = 1; continue; } const b = cellId(bix[id], y - 1, biz[id]); if (b >= 0 && stableBuf[b]) stableBuf[id] = 1; }
    if (y > 0) for (let pass = 0; pass < 2; pass++) for (const id of row) {
      if (!alive[id] || stableBuf[id]) continue;
      const ix = bix[id], iz = biz[id];
      const l = cellId(ix - 1, y, iz), r = cellId(ix + 1, y, iz); if (l >= 0 && r >= 0 && stableBuf[l] && stableBuf[r]) { stableBuf[id] = 1; continue; }
      const f = cellId(ix, y, iz - 1), bk = cellId(ix, y, iz + 1); if (f >= 0 && bk >= 0 && stableBuf[f] && stableBuf[bk]) stableBuf[id] = 1;
    }
  }
  for (let id = 0; id < N; id++) if (alive[id] && !stableBuf[id]) { fell++; killBlock(id, rand(-0.8, 0.8), rand(-0.3, 0.3), rand(-0.8, 0.8), rand(0.05, 0.7) + biy[id] * 0.004); }
  return fell;
}
function breachOpen() { for (let i = NX0 - 39; i <= NX0 + 38; i++) if (colCount[i - 1] === 0 && colCount[i] === 0 && colCount[i + 1] === 0) return true; return false; }

/* ---------------- ball in flight ---------------- */
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshLambertMaterial({ color: 0x9c9486 })); ballMesh.castShadow = true; ballMesh.visible = false; scene.add(ballMesh);
let ball = null, pending = null, trailT = 0, shake = 0;
const impactView = new THREE.Vector3();
const stats = { lastE: 0, lastKilled: 0 };

function fire() {
  if (!state.started || state.over || ball || pending || state.reload > 0) return false;
  const L = computeLaunch(), w = W();
  if (state.shotsLeft < L.cost) { toast(state.shotsLeft === 0 ? 'Bugünlük atış hakkı bitti. «Günü bitir» ile geceyi geçir.' : 'Demir gülle 2 atış hakkı ister. Taş gülleye geç ya da günü bitir.'); return false; }
  state.reload = L.reload;
  if (Math.random() < L.risk) { burst(); return true; }
  state.shotsLeft -= L.cost; state.shots++;
  const m = models[state.weapon];
  if (w.kind === 'treb') { pending = { t: 0.62, L, anim: 0 }; }
  else { pending = { t: 0, L }; }
  updateHUD(); return true;
}
function burst() {
  const p = muzzleWorld(); flashT = 0.5; flash.position.copy(p); flash.intensity = 4000;
  dust(p, 22, 7, 0x444444, 7); sfx('boom', 1.3); shake = 1.2; state.shotsLeft = 0;
  toast(W().kind === 'cannon' ? '💥 Namlu çatladı! Bugün bu top susar. (Fazla barut tehlikeliydi.)' : '💥 Mancınık kolu kırıldı! Bugün atış yok.');
  updateHUD();
}
function release() {
  const L = pending.L, w = W(); pending = null;
  const sig = w.disp; const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  const az = state.az + gauss() * sig, el = cur().el + gauss() * sig;
  const p = muzzleWorld(), v = aimDir(az, el).multiplyScalar(L.v0);
  ball = { p, v, r: L.r, m: L.m, eff: L.eff, t: 0 };
  ballMesh.visible = true; ballMesh.scale.setScalar(L.r); ballMesh.material.color.setHex(MAT[state.mat].col); ballMesh.position.copy(p);
  state.view = 'follow'; shake = w.kind === 'cannon' ? 0.9 : 0.25;
  if (w.kind === 'cannon') {
    const d = aimDir(state.az, cur().el); flashT = 0.12; flash.position.copy(p).addScaledVector(d, 1.5); flash.intensity = 2500;
    for (let i = 0; i < 9; i++) puff(p, _V.copy(d).multiplyScalar(rand(4, 14)).add(new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2))), 1.5, w.d * 9 + rand(0, 3), rand(2, 4), 0xcccccc, 0.55);
    models[state.weapon].userData.recoil = 1; sfx('boom', 1);
  } else sfx('thud', 0.9);
}
function endBall(info) {
  const pos = ball ? ball.p.clone() : new THREE.Vector3(); ball = null; ballMesh.visible = false;
  if (state.view === 'follow') { state.view = 'wall'; state.returnT = state.autoView ? 5 : 0; impactView.copy(pos); impactView.y = clamp(pos.y, 1, 14); orbit.target.copy(impactView); orbit.dist = 32; orbit.yaw = 0.25; orbit.pitch = 0.25; }
  state.previewDirty = true; checkBreach(); updateHUD();
}
function stepFlight(dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 300))), h = dt / n;
  for (let i = 0; i < n && ball; i++) {
    stepBall(ball, h); ball.t += h;
    trailT += h; if (trailT > 0.06) { trailT = 0; puff(ball.p, _V.set(0, 0.2, 0), 0.4, 1.2, 0.9, 0xd8d8d8, 0.25); }
    const hid = probe(ball);
    if (hid !== -1) {
      const hitPos = _probe.clone();
      if (hid === -2) { const water = hitPos.z > MOAT_Z0 && hitPos.z < MOAT_Z1; dust(hitPos, water ? 16 : 10, water ? 3.5 : 4, water ? 0xcfe3ee : 0xa89a78, 3.5); sfx('thud', 0.6); shake = Math.max(shake, 0.3); endBall(); return; }
      if (hid === -3) { dust(hitPos, 12, 4, 0xcbbfa5, 3); sfx('thud', 0.8); shake = Math.max(shake, 0.5); endBall(); return; }
      const res = applyImpact(ball, hitPos);
      stats.lastE = res.E0; stats.lastKilled = res.killed + res.fell;
      dust(hitPos, 10 + Math.min(40, res.killed * 5), 4.5 + Math.min(4, res.killed), 0xbfb298, 4);
      sfx('thud', clamp(res.E0 / 3e6, 0.3, 1.3)); shake = Math.max(shake, clamp(res.E0 / 4e6, 0.25, 1.1));
      if (res.exited) { ball.p.copy(res.pos); ball.v.copy(res.dir).multiplyScalar(Math.sqrt(2 * res.E / ball.m)); continue; }
      endBall(res); return;
    }
    if (ball.p.z < -420 || ball.p.y < -40 || ball.t > 30) { endBall(); return; }
  }
  if (ball) ballMesh.position.copy(ball.p);
}

/* ---------------- day cycle / game flow ---------------- */
function repairNight() {
  let healed = 0, rebuilt = 0;
  for (let i = 0; i < N; i++) if (alive[i] && hp[i] < 1) { hp[i] = Math.min(1, hp[i] + 0.3); wall.setColorAt(i, blockColor(i)); healed++; }
  wallState.col = true;
  const cand = []; for (let i = 0; i < N; i++) if (!alive[i] && stableCandidate(i)) cand.push(i);
  for (let k = cand.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [cand[k], cand[j]] = [cand[j], cand[k]]; }
  const lim = Math.min(cand.length, 10 + Math.floor(state.day * 0.6));
  for (let k = 0; k < lim; k++) { if (Math.random() < 0.7) { const id = cand[k]; if (cellId(bix[id], biy[id], biz[id]) < 0) { reviveBlock(id); rebuilt++; } } }
  return { healed, rebuilt };
}
function stableCandidate(i) { const iy = biy[i]; if (cellId(bix[i], iy, biz[i]) >= 0) return false; if (iy === 0) return true; const b = cellId(bix[i], iy - 1, biz[i]); return b >= 0; }
function endDay() {
  if (!state.started || state.over || ball || pending) return;
  state.day++; if (state.day > SIEGE_DAYS) { return finish(false); }
  const r = repairNight(); state.shotsLeft = SHOTS_PER_DAY; state.reload = 0; state.previewDirty = true;
  toast(`Gün ${state.day}. Gece Bizanslılar ${r.healed} bloğu onardı, ${r.rebuilt} boşluğa ahşap çit çaktı.`);
  checkBreach(); updateHUD();
}
function checkBreach() { if (!state.over && breachOpen()) finish(true); }
function finish(win) {
  state.over = true; prevPts.visible = marker.visible = false;
  const t = document.getElementById('e-title'), x = document.getElementById('e-text');
  if (win) { t.textContent = 'GEDİK AÇILDI — HÜCUM!'; x.innerHTML = `Surda 3,75 metre genişliğinde bir yol açtın.<br><b>${state.day}. günde</b>, toplam <b>${state.shots} atışla</b>.<br><br>Tarihte kuşatma 53 gün sürdü; son hücum 29 Mayıs 1453 sabahı geldi. Sen kaç günde başardın?`; }
  else { t.textContent = 'KUŞATMA BAŞARISIZ'; x.innerHTML = `53 gün doldu, gedik açamadın. ${state.shots} atış yaptın.<br>Yeni bir plan dene: farklı silah, daha iyi nişan, atışları aynı noktaya yığmak.`; }
  setTimeout(() => ov('ov-end', true), win ? 2200 : 300);
}

/* ---------------- camera ---------------- */
const orbit = { target: new THREE.Vector3(0, 5, 10), yaw: 0, pitch: 0.2, dist: 80 };
const camLook = new THREE.Vector3(0, 4, 0); let camInit = false;
function aimCamTargets(pos, look) {
  const d = aimDir(state.az, 0), w = W(); const back = w.kind === 'treb' ? 30 : 11, up = w.kind === 'treb' ? 13 : 4.2;
  pos.set(state.x - d.x * back, up, CANNON_Z - d.z * back);
  const ang = cur().el * D2R; look.set(state.x + d.x * 90, 2.5 + Math.tan(ang) * 28, CANNON_Z + d.z * 90);
}
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3();
function updateCamera(dt) {
  if (state.view === 'aim') aimCamTargets(_cp, _cl);
  else if (state.view === 'follow' && ball) { const vh = ball.v.clone().normalize(); _cp.copy(ball.p).addScaledVector(vh, -18); _cp.y = Math.max(_cp.y + 3.2, 2.5); _cl.copy(ball.p).addScaledVector(vh, 12); }
  else if (state.view === 'follow') { _cp.copy(camera.position); _cl.copy(camLook); }
  else { const t = orbit.target; _cp.set(t.x + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist, t.y + Math.sin(orbit.pitch) * orbit.dist, t.z + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist); _cp.y = Math.max(_cp.y, 1.2); _cl.copy(t); }
  if (!camInit) { camera.position.copy(_cp); camLook.copy(_cl); camInit = true; }
  const k = 1 - Math.exp(-dt * (state.view === 'follow' ? 9 : 4.5));
  camera.position.lerp(_cp, k); camLook.lerp(_cl, k);
  const sh = shake * 0.5; if (shake > 0) { shake = Math.max(0, shake - dt * 2.2); }
  camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh;
  camera.lookAt(camLook);
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  const hf = 62 * D2R; camera.fov = clamp(2 * Math.atan(Math.tan(hf / 2) / Math.max(camera.aspect, 0.01)) / D2R, 46, 100); if (camera.aspect > 1.6) camera.fov = 52; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------------- input ---------------- */
const ptrs = new Map(); let pinch0 = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
canvas.addEventListener('pointerup', e => ptrs.delete(e.pointerId)); canvas.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (state.view === 'wall') orbit.dist = clamp(orbit.dist * (pinch0 / d), 10, 220); pinch0 = d; return; }
  if (state.view === 'aim') { setAz(state.az + dx * 0.07); setEl(cur().el - dy * 0.03); }
  else if (state.view === 'wall') { orbit.yaw -= dx * 0.005; orbit.pitch = clamp(orbit.pitch + dy * 0.004, 0.03, 1.4); state.returnT = 0; }
});
canvas.addEventListener('wheel', e => { if (state.view === 'wall') { orbit.dist = clamp(orbit.dist * (1 + e.deltaY * 0.001), 10, 220); e.preventDefault(); } }, { passive: false });
addEventListener('keydown', e => {
  if (e.code === 'Space') { fire(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') setAz(state.az - 0.2); else if (e.key === 'ArrowRight') setAz(state.az + 0.2);
  else if (e.key === 'ArrowUp') setEl(cur().el + 0.1); else if (e.key === 'ArrowDown') setEl(cur().el - 0.1);
});

/* ---------------- UI ---------------- */
const $ = id => document.getElementById(id);
const sx = $('s-x'), saz = $('s-az'), sel = $('s-el'), spw = $('s-pw');
function setAz(v) { state.az = clamp(v, -25, 25); saz.value = state.az; state.previewDirty = true; syncOut(); }
function setEl(v) { const w = W(); cur().el = clamp(v, w.elMin, w.elMax); sel.value = cur().el; state.previewDirty = true; syncOut(); }
function syncOut() { $('o-x').textContent = state.x.toFixed(0) + ' m'; $('o-az').textContent = state.az.toFixed(1) + '°'; $('o-el').textContent = cur().el.toFixed(1) + '°'; $('o-pw').textContent = cur().p.toFixed(cur().p % 1 ? 1 : 0) + (W().kind === 'treb' ? ' t' : ' kg'); }
sx.oninput = () => { state.x = +sx.value; state.previewDirty = true; syncOut(); };
saz.oninput = () => setAz(+saz.value); sel.oninput = () => setEl(+sel.value);
spw.oninput = () => { cur().p = +spw.value; state.previewDirty = true; syncOut(); };
function applyWeaponUI() {
  const w = W(); $('l-pw').textContent = w.pLabel; spw.min = w.pMin; spw.max = w.pMax; spw.step = w.pStep; spw.value = cur().p;
  sel.min = w.elMin; sel.max = w.elMax; sel.value = cur().el;
  for (const k in models) models[k].visible = k === state.weapon;
  document.querySelectorAll('#tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.k === state.weapon));
  document.querySelectorAll('#mats .tab').forEach(b => b.classList.toggle('on', b.dataset.k === state.mat));
  syncOut(); state.previewDirty = true;
}
for (const k in WEAPONS) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.k = k; b.textContent = WEAPONS[k].label; b.onclick = () => { if (ball || pending) return; state.weapon = k; applyWeaponUI(); }; $('tabs').appendChild(b); }
for (const k in MAT) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.k = k; b.textContent = MAT[k].name; b.onclick = () => { state.mat = k; applyWeaponUI(); }; $('mats').appendChild(b); }
function updateInfo() {
  if (!lastPreview) return; const L = lastPreview.L, w = W(); const riskTxt = L.risk > 0.15 ? `<span class="warn">Çatlama riski %${Math.round(L.risk * 100)}</span>` : `Çatlama riski %${Math.max(1, Math.round(L.risk * 100))}`;
  $('info').innerHTML = `Gülle <b>${L.m.toFixed(0)} kg</b> (Ø${(w.d * 100).toFixed(0)} cm) · Çıkış hızı <b>${L.v0.toFixed(0)} m/s</b> · Enerji <b>${(L.E / 1e6).toFixed(2)} MJ</b><br>${riskTxt} · Yükleme ${L.reload.toFixed(1)} sn · Atış hakkı ${L.cost}` + (lastPreview.hit ? ` · Uçuş ${lastPreview.t.toFixed(1)} sn` : '');
}
function updateHUD() {
  $('h-day').textContent = `${state.day} / ${SIEGE_DAYS}`; $('h-left').textContent = state.shotsLeft; $('h-shots').textContent = state.shots;
  const pct = Math.round(aliveCount / totalBlocks * 100); $('h-int').textContent = pct + '%'; $('h-bar').style.width = pct + '%';
}
let toastTO; function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTO); toastTO = setTimeout(() => t.classList.remove('show'), 3800); }
function ov(id, on) { $(id).classList.toggle('show', on); }
$('b-fire').onclick = () => { ensureAudio(); fire(); };
$('b-day').onclick = endDay;
$('b-view').onclick = () => { if (state.view === 'aim') { state.view = 'wall'; state.autoView = false; orbit.target.set(state.x * 0.3, 5, 10); orbit.dist = 80; orbit.yaw = 0.2; orbit.pitch = 0.22; $('b-view').textContent = 'Nişan'; } else { state.view = 'aim'; state.autoView = true; $('b-view').textContent = 'Duvar'; } };
$('b-prev').onclick = e => { state.preview = !state.preview; e.currentTarget.classList.toggle('on', state.preview); state.previewDirty = true; };
$('b-snd').onclick = e => { muted = !muted; e.currentTarget.classList.toggle('on', !muted); e.currentTarget.textContent = muted ? '🔇' : '🔊'; ensureAudio(); };
$('b-fold').onclick = e => { const f = $('panel').classList.toggle('folded'); e.currentTarget.textContent = f ? '▴' : '▾'; };
$('b-help').onclick = () => ov('ov-intro', true);
$('b-start').onclick = () => { ensureAudio(); ov('ov-intro', false); if (!state.started) { state.started = true; state.previewDirty = true; } };
$('b-again').onclick = () => location.reload();

/* ---------------- main loop ---------------- */
function update(dt) {
  if (state.reload > 0) { state.reload = Math.max(0, state.reload - dt); }
  const m = models[state.weapon];
  if (pending) {
    const w = W();
    if (w.kind === 'treb') { pending.anim += dt; const u = clamp(pending.anim / 0.9, 0, 1), e = u * u; const a = m.userData.restAngle + (m.userData.fireAngle - m.userData.restAngle) * e; m.userData.arm.rotation.x = -a; pending.t -= dt; if (pending.t <= 0) release(); }
    else release();
  } else if (models.manc.userData.arm && !ball && state.reload <= 0 && state.weapon === 'manc') { /* yeniden kurma */ }
  if (models.manc.userData.arm && !pending) { const a = models.manc.userData.arm; const target = -models.manc.userData.restAngle; a.rotation.x += (target - a.rotation.x) * Math.min(1, dt * (state.reload > 0 ? 0.6 : 3)); }
  for (const k of ['sahi', 'orta']) { const u = models[k].userData; if (u.recoil > 0) { u.recoil = Math.max(0, u.recoil - dt * 1.6); u.barrelG.position.z = u.recoil * 0.9; } }
  if (ball) stepFlight(dt);
  updateDebris(dt); updateEffects(dt);
  if (flashT > 0) { flashT -= dt; flash.intensity = Math.max(0, flash.intensity * 0.8); if (flashT <= 0) flash.intensity = 0; }
  if (state.returnT > 0) { state.returnT -= dt; if (state.returnT <= 0 && state.view === 'wall' && state.autoView) { state.view = 'aim'; $('b-view').textContent = 'Duvar'; } }
  if (state.previewDirty) updatePreview();
  if (state.view === 'aim' || state.view === 'follow') { /* kamera nişan modunda silahı izler */ }
  muzzleCache = null;
}
let muzzleCache = null;
const rlEl = $('rl'), fireBtn = $('b-fire');
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.started || true) update(dt);
  updateCamera(dt);
  const rd = state.reload > 0 || ball || pending; fireBtn.disabled = !!(rd) || state.over; rlEl.style.width = state.reload > 0 ? (100 * state.reload / Math.max(0.1, computeLaunch().reload)) + '%' : '0';
  if (wallState.mat) { wall.instanceMatrix.needsUpdate = true; wallState.mat = false; } if (wallState.col) { wall.instanceColor.needsUpdate = true; wallState.col = false; }
  if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
  hudT += dt; if (hudT > 0.4) { hudT = 0; updateHUD(); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
applyWeaponUI(); updateHUD(); syncOut(); updatePreview();
requestAnimationFrame(frame);

/* test / hata ayıklama API'si */
window.__fetih = {
  state, WEAPONS, MAT, fire, endDay, setAz, setEl, computeLaunch, update, breachOpen, stats,
  get aliveCount() { return aliveCount; }, get total() { return totalBlocks; }, get ball() { return ball; }, get pending() { return pending; },
  setPower(p) { cur().p = p; spw.value = p; state.previewDirty = true; syncOut(); }, setWeapon(k) { state.weapon = k; applyWeaponUI(); }, setMat(k) { state.mat = k; applyWeaponUI(); },
  setX(x) { state.x = x; sx.value = x; state.previewDirty = true; syncOut(); }, start() { state.started = true; ov('ov-intro', false); state.previewDirty = true; },
  get preview() { return lastPreview; }, dumpCols(a,b){ const r=[]; for(let ix=a;ix<=b;ix++){ const row=[]; for(let iz=0;iz<20;iz++){ let c=''; for(let iy=0;iy<=1;iy++){ const id=cellId(ix,iy,iz); c+= id<0?'.':(isPal[id]?'p':'#'); } row.push(c);} r.push(ix+': '+row.join(' ')); } return r; }, colCount, renderer, camera, scene
};
