// Videodaki hareketi takip eder: köşe noktaları + piramitli Lucas-Kanade + RANSAC.
// Her işaretin hareketi kendi çevresindeki noktalardan hesaplanır (paralaks için).
const WIDTH = 480, LEVELS = 3, WIN = 7, FPS = 15;

function halve({ d, w, h }) {
  const W = w >> 1, H = h >> 1, o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = 2 * y * w + 2 * x;
    o[y * W + x] = (d[i] + d[i + 1] + d[i + w] + d[i + w + 1]) / 4;
  }
  return { d: o, w: W, h: H };
}

function sample({ d, w }, x, y) {
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
  return (d[i] * (1 - fx) + d[i + 1] * fx) * (1 - fy) + (d[i + w] * (1 - fx) + d[i + w + 1] * fx) * fy;
}

// Izgara hücresi başına en belirgin köşe
export function corners(img, cell = 16) {
  const { d, w, h } = img, out = [];
  for (let cy = 12; cy + cell < h - 12; cy += cell) for (let cx = 12; cx + cell < w - 12; cx += cell) {
    let best = 400, point = null;
    for (let y = cy; y < cy + cell; y += 2) for (let x = cx; x < cx + cell; x += 2) {
      let a = 0, b = 0, c = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
        const i = (y + v) * w + x + u, gx = (d[i + 1] - d[i - 1]) / 2, gy = (d[i + w] - d[i - w]) / 2;
        a += gx * gx; b += gx * gy; c += gy * gy;
      }
      const score = (a + c - Math.hypot(a - c, 2 * b)) / 2;
      if (score > best) { best = score; point = [x, y]; }
    }
    if (point) out.push(point);
  }
  return out;
}

function lucasKanade(prev, next, [px, py]) {
  let gx = 0, gy = 0;
  for (let l = LEVELS - 1; l >= 0; l--) {
    const I = prev[l], J = next[l], x = px / 2 ** l, y = py / 2 ** l, m = WIN + 2;
    gx *= 2; gy *= 2;
    if (x < m || y < m || x > I.w - m - 1 || y > I.h - m - 1) continue;
    const T = [], X = [], Y = [];
    let a = 0, b = 0, c = 0;
    for (let v = -WIN; v <= WIN; v++) for (let u = -WIN; u <= WIN; u++) {
      const ix = (sample(I, x + u + 1, y + v) - sample(I, x + u - 1, y + v)) / 2;
      const iy = (sample(I, x + u, y + v + 1) - sample(I, x + u, y + v - 1)) / 2;
      T.push(sample(I, x + u, y + v)); X.push(ix); Y.push(iy);
      a += ix * ix; b += ix * iy; c += iy * iy;
    }
    const det = a * c - b * b;
    if (det < 1e-3) return null;
    for (let it = 0; it < 12; it++) {
      const qx = x + gx, qy = y + gy;
      if (qx < m || qy < m || qx > J.w - m - 1 || qy > J.h - m - 1) return null;
      let e = 0, f = 0, n = 0;
      for (let v = -WIN; v <= WIN; v++) for (let u = -WIN; u <= WIN; u++, n++) {
        const diff = T[n] - sample(J, qx + u, qy + v);
        e += diff * X[n]; f += diff * Y[n];
      }
      const dx = (c * e - b * f) / det, dy = (a * f - b * e) / det;
      gx += dx; gy += dy;
      if (dx * dx + dy * dy < 0.001) break;
    }
  }
  return [px + gx, py + gy];
}

export function matchFrames(prev, next) {
  const pairs = [];
  for (const p of corners(prev[0])) {
    const q = lucasKanade(prev, next, p);
    if (!q) continue;
    const back = lucasKanade(next, prev, q);
    if (back && Math.hypot(back[0] - p[0], back[1] - p[1]) < 0.8) pairs.push([p, q]);
  }
  return pairs;
}

// Benzerlik dönüşümü: [a, b, tx, ty] → x' = a·x − b·y + tx, y' = b·x + a·y + ty
export const apply = ([a, b, tx, ty], [x, y]) => [a * x - b * y + tx, b * x + a * y + ty];
export const compose = (m, n) => [m[0] * n[0] - m[1] * n[1], m[1] * n[0] + m[0] * n[1], ...apply(m, [n[2], n[3]])];

function fit(pairs) {
  const n = pairs.length;
  let px = 0, py = 0, qx = 0, qy = 0;
  for (const [p, q] of pairs) { px += p[0] / n; py += p[1] / n; qx += q[0] / n; qy += q[1] / n; }
  let s = 0, a = 0, b = 0;
  for (const [p, q] of pairs) {
    const x = p[0] - px, y = p[1] - py, u = q[0] - qx, v = q[1] - qy;
    s += x * x + y * y; a += x * u + y * v; b += x * v - y * u;
  }
  if (s < 1e-6) return null;
  a /= s; b /= s;
  return [a, b, qx - a * px + b * py, qy - b * px - a * py];
}

export function estimate(pairs) {
  if (pairs.length < 6) return null;
  let best = [], seed = 7;
  const rand = () => (seed = (seed * 48271) % 2147483647) % pairs.length;
  for (let it = 0; it < 120; it++) {
    const m = fit([pairs[rand()], pairs[rand()]]);
    if (!m) continue;
    const inliers = pairs.filter(([p, q]) => { const r = apply(m, p); return Math.hypot(r[0] - q[0], r[1] - q[1]) < 1.5; });
    if (inliers.length > best.length) best = inliers;
  }
  if (best.length < Math.max(5, pairs.length * 0.3)) return null;
  return fit(best);
}

function seek(video, t) {
  if (Math.abs(video.currentTime - t) < 1e-3 && video.readyState >= 2) return Promise.resolve();
  return new Promise((done) => { video.addEventListener('seeked', done, { once: true }); video.currentTime = t; });
}

/**
 * mark.pts (video genişliğine göre 0..1 koordinatlar) noktasını mark.t0 anından ileri ve geri izler.
 * Sahne kesmesinde durur. Sonuç: { start, end, keys: [{ t, m }] }
 */
export async function track(video, mark, onProgress = () => {}) {
  const w = WIDTH, h = Math.round((WIDTH * video.videoHeight) / video.videoWidth);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const grab = async (t) => {
    await seek(video, t);
    ctx.drawImage(video, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data, d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = 0.299 * rgba[4 * i] + 0.587 * rgba[4 * i + 1] + 0.114 * rgba[4 * i + 2];
    const pyramid = [{ d, w, h }];
    while (pyramid.length < LEVELS) pyramid.push(halve(pyramid.at(-1)));
    return pyramid;
  };
  const anchor = mark.pts.reduce((s, p) => [s[0] + (p[0] * w) / mark.pts.length, s[1] + (p[1] * w) / mark.pts.length], [0, 0]);
  const first = await grab(mark.t0);
  const keys = [{ t: mark.t0, m: [1, 0, 0, 0] }];
  const limit = video.duration - 0.05;
  for (const dir of [1, -1]) {
    let prev = first, m = [1, 0, 0, 0];
    for (let i = 1; ; i++) {
      const t = mark.t0 + (dir * i) / FPS;
      if (t < 0 || t > limit) break;
      const next = await grab(t);
      const at = apply(m, anchor);
      const near = matchFrames(prev, next)
        .map((pair) => [Math.hypot(pair[0][0] - at[0], pair[0][1] - at[1]), pair])
        .sort((a, b) => a[0] - b[0]).slice(0, 45).map((x) => x[1]);
      const step = estimate(near);
      if (!step) break; // sahne değişti
      m = compose(step, m);
      const [x, y] = apply(m, anchor);
      if (x < -w * 0.15 || x > w * 1.15 || y < -h * 0.15 || y > h * 1.15) break; // kadrajdan çıktı
      keys.push({ t, m });
      prev = next;
      if (i % 3 === 0) onProgress(t / video.duration);
    }
  }
  keys.sort((a, b) => a.t - b.t);
  // Dönüşümü piksel biriminden genişliğe göre birime çevir
  for (const k of keys) k.m = [k.m[0], k.m[1], k.m[2] / w, k.m[3] / w];
  return { start: keys[0].t, end: keys.at(-1).t, keys };
}

// t anında işaretin noktaları (0..1, genişliğe göre); görünmüyorsa null
export function positionAt(mark, t) {
  const tr = mark.track;
  if (!tr || t < tr.start - 0.1 || t > tr.end + 0.1) return null;
  let i = tr.keys.findIndex((k) => k.t >= t);
  if (i < 0) i = tr.keys.length - 1;
  const b = tr.keys[i], a = tr.keys[Math.max(0, i - 1)];
  const f = b.t === a.t ? 1 : Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  const m = a.m.map((v, j) => v + (b.m[j] - v) * f);
  return mark.pts.map((p) => apply(m, p));
}
