// Harita karolarını doğrudan tuvale çizer (Web Mercator).
const TILE = 512; // 256'lık karo 2 kat büyütülür: yazılar videoda okunur, daha az karo indirilir
const cache = new Map();

export function project({ lat, lon }, z) {
  const s = TILE * 2 ** z, sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
}

function load(z, x, y) {
  const key = `${z}/${x}/${y}`;
  if (!cache.has(key)) {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // yoksa tuval kirlenir ve video kaydedilemez
    img.ready = new Promise((done) => {
      img.onload = () => done(true);
      img.onerror = () => { cache.delete(key); done(false); };
    });
    img.src = `https://tile.openstreetmap.org/${key}.png`;
    cache.set(key, img);
  }
  return cache.get(key);
}

function visibleTiles(center, zoom, w, h) {
  const z = Math.floor(zoom), k = 2 ** (zoom - z), c = project(center, z), max = 2 ** z, list = [];
  for (let x = Math.floor((c.x - w / 2 / k) / TILE); x <= Math.floor((c.x + w / 2 / k) / TILE); x++)
    for (let y = Math.floor((c.y - h / 2 / k) / TILE); y <= Math.floor((c.y + h / 2 / k) / TILE); y++)
      if (y >= 0 && y < max)
        list.push({ z, x: ((x % max) + max) % max, y, dx: w / 2 + (x * TILE - c.x) * k, dy: h / 2 + (y * TILE - c.y) * k, size: TILE * k });
  return list;
}

export async function preloadMap(center, fromZoom, toZoom, w, h) {
  const waits = [];
  for (let z = fromZoom; z <= toZoom; z++) for (const t of visibleTiles(center, z, w, h)) waits.push(load(t.z, t.x, t.y).ready);
  const ok = await Promise.all(waits);
  return ok.every(Boolean);
}

export function drawMap(ctx, center, zoom, w, h) {
  ctx.fillStyle = '#e5e3df';
  ctx.fillRect(0, 0, w, h);
  for (const t of visibleTiles(center, zoom, w, h)) {
    const img = load(t.z, t.x, t.y);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, t.dx, t.dy, t.size + 1, t.size + 1);
  }
}

export function screenPoint(point, center, zoom, w, h) {
  const p = project(point, zoom), c = project(center, zoom);
  return { x: w / 2 + p.x - c.x, y: h / 2 + p.y - c.y };
}

// Tüm noktalar, merkez ortada kalacak şekilde w x h alanına sığsın
export function fitZoom(center, points, w, h) {
  for (let z = 17; z > 10; z -= 0.25) {
    const c = project(center, z);
    if (points.every((p) => { const q = project(p, z); return Math.abs(q.x - c.x) < w / 2 && Math.abs(q.y - c.y) < h / 2; })) return z;
  }
  return 10;
}
