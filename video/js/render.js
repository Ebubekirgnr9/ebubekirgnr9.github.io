// Sahne sırası ve çizimi: açılış → videolar → harita → yakındaki yerler → kapanış
import { drawMap, fitZoom, screenPoint } from './mapdraw.js';
import { walkMinutes, formatDistance } from './places.js';
import { ICONS } from './icons.js';
import { drawMarks, drawHeadline, drawWatermark } from './marks.js';

export const FORMATS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
export const FADE = 0.7;

const SANS = "'Manrope', system-ui, sans-serif";
export const THEMES = {
  modern: {
    head: SANS, headWeight: 800, body: SANS, bold: 800, accent: '#2f6bff', onAccent: '#ffffff',
    card: '#ffffff', ink: '#0d1526', muted: '#68738a', line: '#e7eaf1', shade: '7,12,24', map: 'saturate(.7) brightness(1.03)',
  },
  luks: {
    head: "'Playfair Display', Georgia, serif", headWeight: 700, body: SANS, bold: 800, accent: '#c9a45c', onAccent: '#14110b',
    card: '#14120e', ink: '#f7f1e3', muted: '#a59c87', line: '#2c2820', shade: '10,8,4', map: 'grayscale(1) invert(.9) sepia(.3) brightness(.85)',
  },
  enerjik: {
    head: "'Montserrat', system-ui, sans-serif", headWeight: 800, body: "'Montserrat', system-ui, sans-serif", bold: 800,
    accent: '#ff5630', onAccent: '#ffffff', card: '#fff8ef', ink: '#211512', muted: '#8a756d', line: '#f2e3d5', shade: '32,8,14', map: 'saturate(1.15)',
  },
};

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const rise = (local, delay, dur = 0.8) => ease((local - delay) / dur);

// Yazı tipleri ve ikonlar çizimden önce hazır olmalı
const iconCache = new Map();
function iconImage(name, color) {
  const key = name + color;
  if (!iconCache.has(key)) {
    const img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`);
    iconCache.set(key, img);
  }
  return iconCache.get(key);
}

export async function loadAssets() {
  const fonts = ["500 20px 'Manrope'", "800 20px 'Manrope'", "700 20px 'Playfair Display'", "600 20px 'Montserrat'", "800 20px 'Montserrat'"];
  const icons = Object.values(THEMES).flatMap((t) => Object.keys(ICONS).flatMap((n) => [iconImage(n, t.accent), iconImage(n, t.onAccent)]));
  await Promise.allSettled([...fonts.map((f) => document.fonts.load(f, 'AaİışŞğ')), ...icons.map((i) => i.decode())]);
}

export function placesLayout(W, H) {
  if (W > H) return { wide: true, mapW: Math.round(W * 0.6), mapH: H };
  return { wide: false, mapW: W, mapH: Math.round(H * (H > W ? 0.54 : 0.46)) };
}

export function buildTimeline(state) {
  const scenes = state.drone ? [] : [{ type: 'intro', dur: 4 }];
  const limit = state.drone ? Infinity : state.maxClip;
  for (const clip of state.clips) scenes.push({ type: 'clip', clip, dur: Math.max(1.5, Math.min(clip.video.duration || state.maxClip, limit)) });
  if (state.center && !state.drone) {
    const places = state.places.filter((p) => p.selected);
    scenes.push({ type: 'map', dur: 5.5, places });
    if (places.length) scenes.push({ type: 'places', places, dur: 4.5 + places.length * 0.6 });
  }
  if (!state.drone || state.phone || !scenes.length) scenes.push({ type: 'outro', dur: 5 });
  let t = 0;
  for (const s of scenes) { s.start = t; t += s.dur - FADE; }
  return { scenes, duration: t + FADE };
}

// Düzenleme ekranı: seçili videonun o anki karesi ve işaretleri
export function drawStill(ctx, state, clip) {
  const { width: W, height: H } = ctx.canvas;
  const env = { ctx, state, W, H, u: Math.min(W, H) / 1080, theme: THEMES[state.theme] };
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const view = footage(env, clip.video, 1);
  if (view) drawMarks(ctx, clip.marks, clip.video.currentTime, view, env.u);
  return view;
}

export function drawFrame(ctx, state, timeline, t) {
  const { width: W, height: H } = ctx.canvas;
  const env = { ctx, state, timeline, t, W, H, u: Math.min(W, H) / 1080, theme: THEMES[state.theme] };
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  for (const s of timeline.scenes) {
    const local = t - s.start;
    if (local < 0 || local > s.dur) continue;
    ctx.save();
    ctx.globalAlpha = s.start === 0 ? 1 : ease(local / FADE);
    ctx.textBaseline = 'alphabetic';
    DRAW[s.type](env, s, local);
    ctx.restore();
  }
}

// ---- Yardımcılar ----
function font(env, size, weight, family = env.theme.body) {
  env.ctx.font = `${weight} ${size * env.u}px ${family}`;
}

function spaced(env, str, x, y, spacing) {
  env.ctx.letterSpacing = `${spacing * env.u}px`;
  env.ctx.fillText(str, x, y);
  env.ctx.letterSpacing = '0px';
}

function wrap(ctx, str, maxWidth, maxLines = 3) {
  const lines = [];
  let line = '';
  for (const word of str.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) lines.splice(maxLines - 1, lines.length, lines.slice(maxLines - 1).join(' '));
  return lines;
}

function fade(ctx, k, draw) {
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha *= k;
  draw();
  ctx.restore();
}

function box(ctx, x, y, w, h, r, color, shadow = 0) {
  ctx.save();
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow / 4; }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function icon({ ctx }, name, color, cx, cy, size) {
  const img = iconImage(name, color);
  if (img.complete && img.naturalWidth) ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
}

function scrim({ ctx, W, H, theme }, from, to, alpha) {
  const g = ctx.createLinearGradient(0, H * from, 0, H * to);
  g.addColorStop(0, `rgba(${theme.shade},0)`);
  g.addColorStop(1, `rgba(${theme.shade},${alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(H * from, H * to), W, Math.abs(H * (to - from)));
}

// Videoyu kareyi tam dolduracak şekilde çizer; oran çok farklıysa bulanık zemin üstünde bütün gösterir
function footage(env, video, scale, { full = false, dim = 0 } = {}) {
  const { ctx, W, H, u, theme } = env;
  const vw = video?.videoWidth, vh = video?.videoHeight;
  let view = null;
  if (!vw) {
    const g = ctx.createRadialGradient(W * 0.8, H * 0.15, 0, W * 0.5, H * 0.5, Math.max(W, H));
    g.addColorStop(0, theme.accent);
    g.addColorStop(0.75, `rgb(${theme.shade})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    const cover = Math.max(W / vw, H / vh), contain = Math.min(W / vw, H / vh);
    const draw = (k) => {
      view = { x: (W - vw * k) / 2, y: (H - vh * k) / 2, w: vw * k };
      ctx.drawImage(video, view.x, view.y, vw * k, vh * k);
    };
    const tone = 'saturate(1.1) contrast(1.05)';
    ctx.save();
    if (!full && cover / contain > 1.8) {
      ctx.filter = `blur(${36 * u}px) brightness(.55)`;
      draw(cover * 1.12);
      ctx.filter = tone;
      draw(contain * scale);
    } else {
      ctx.filter = tone;
      draw(cover * scale);
    }
    ctx.restore();
  }
  if (dim) { ctx.fillStyle = `rgba(${theme.shade},${dim})`; ctx.fillRect(0, 0, W, H); }
  return view;
}

function logo({ ctx, W, u, state }, x, y, maxH, center = false) {
  const img = state.logo;
  if (!img) return;
  const k = Math.min((maxH * u) / img.height, (W * 0.4) / img.width);
  ctx.drawImage(img, center ? x - (img.width * k) / 2 : x, y, img.width * k, img.height * k);
}

function attribution(env, x, y) {
  const { ctx, u } = env;
  font(env, 18, 500);
  const label = '© OpenStreetMap katkıcıları', w = ctx.measureText(label).width;
  box(ctx, x - w - 20 * u, y - 30 * u, w + 16 * u, 26 * u, 8 * u, 'rgba(255,255,255,.85)');
  ctx.fillStyle = '#333';
  ctx.textAlign = 'right';
  ctx.fillText(label, x - 12 * u, y - 11 * u);
  ctx.textAlign = 'left';
}

// Damla biçimli ana konum işareti
function homePin(env, x, y, k) {
  const { ctx, u, theme } = env, r = 46 * u * k;
  if (!r) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 24 * u;
  ctx.shadowOffsetY = 8 * u;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(x, y - r * 1.5, r, Math.PI * 0.8, Math.PI * 0.2);
  ctx.quadraticCurveTo(x + r * 0.3, y - r * 0.4, x, y);
  ctx.quadraticCurveTo(x - r * 0.3, y - r * 0.4, x - r * 0.81, y - r * 0.91);
  ctx.fill();
  ctx.restore();
  icon(env, 'ev', theme.onAccent, x, y - r * 1.5, r * 1.1);
}

function badge(env, name, x, y, r) {
  const { ctx, u, theme } = env;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = 16 * u;
  ctx.shadowOffsetY = 4 * u;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.84, 0, Math.PI * 2);
  ctx.fill();
  icon(env, name, theme.onAccent, x, y, r * 1.05);
}

// Otomatik mod: seçili yerler video boyunca sırayla listeye eklenir.
// Videodan kamera yönü bilinemediği için sahnede bir noktaya değil, ekrana sabit yazılır.
function nearby(env) {
  const { ctx, state, timeline, t, W, H, u, theme } = env;
  if (!state.center) return;
  const labelled = new Set(state.clips.flatMap((c) => c.marks || []).filter((m) => m.type === 'label').map((m) => m.text));
  const places = state.places.filter((p) => p.selected && !labelled.has(p.name)).slice(0, H > W ? 5 : 6);
  const clips = timeline.scenes.filter((s) => s.type === 'clip');
  if (!places.length || !clips.length) return;
  const end = clips.at(-1).start + clips.at(-1).dur, start = Math.min(4, end * 0.2);
  const step = Math.min(1.5, ((end - start) * 0.6) / places.length);
  if (t < start) return;
  const w = Math.min(560 * u, W - 80 * u), rowH = 92 * u, gap = 12 * u;
  const x = W - w - 40 * u;
  const y0 = H > W ? H - places.length * (rowH + gap) - 100 * u : 50 * u;
  places.forEach((p, i) => {
    const k = rise(t, start + i * step, 0.6);
    fade(ctx, k, () => {
      const y = y0 + i * (rowH + gap), rx = x + (1 - k) * 90 * u;
      box(ctx, rx, y, w, rowH, 20 * u, `rgba(${theme.shade},.78)`, 20 * u);
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(rx + 48 * u, y + rowH / 2, 30 * u, 0, Math.PI * 2);
      ctx.fill();
      icon(env, p.cat.id, theme.onAccent, rx + 48 * u, y + rowH / 2, 34 * u);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      font(env, 29, 800);
      ctx.fillText(p.name, rx + 96 * u, y + 41 * u, w - 116 * u);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      font(env, 23, 500);
      ctx.fillText(`${formatDistance(p.dist)} · yürüyerek ~${walkMinutes(p.dist)} dk`, rx + 96 * u, y + 72 * u, w - 116 * u);
    });
  });
  fade(ctx, rise(t, start, 0.6), () => attribution(env, W - 40 * u, y0 + places.length * (rowH + gap) + 30 * u));
}

// ---- Sahneler ----
const DRAW = {
  intro(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    footage(env, state.clips[0]?.video, 1.12 - 0.1 * clamp(local / s.dur), { full: true, dim: 0.18 });
    scrim(env, 0.15, 1, 0.94);
    logo(env, 72 * u, 80 * u, 120);

    const x = 72 * u, maxW = Math.min(W - 144 * u, 1200 * u);
    const titleSize = W > H ? 96 : 100;
    font(env, titleSize, theme.headWeight, theme.head);
    const title = wrap(ctx, state.title || 'Yeni ilan', maxW);
    font(env, 30, 800);
    const chips = state.desc.split(/[·|•,]/).map((c) => c.trim()).filter(Boolean);
    const rows = [[]];
    let used = 0;
    for (const chip of chips) {
      const w = ctx.measureText(chip).width + 56 * u;
      if (used + w > maxW && rows.at(-1).length) { rows.push([]); used = 0; }
      rows.at(-1).push({ chip, w });
      used += w + 14 * u;
    }
    const lh = titleSize * 1.12 * u;
    let y = H - 90 * u - (state.price ? 120 * u : 0) - (chips.length ? rows.length * 80 * u + 20 * u : 0) - title.length * lh;

    fade(ctx, rise(local, 0.2), () => {
      ctx.fillStyle = theme.accent;
      ctx.fillRect(x, y - 36 * u, 90 * u * rise(local, 0.3, 1.2), 8 * u);
      ctx.fillStyle = '#fff';
      font(env, 28, 800);
      spaced(env, (state.contact || 'Yeni ilan').toLocaleUpperCase('tr'), x, y - 62 * u, 6);
    });
    font(env, titleSize, theme.headWeight, theme.head);
    title.forEach((line, i) => fade(ctx, rise(local, 0.4 + i * 0.15), () => {
      font(env, titleSize, theme.headWeight, theme.head);
      ctx.fillStyle = '#fff';
      ctx.fillText(line, x, y + lh * (i + 0.85) + (1 - rise(local, 0.4 + i * 0.15)) * 50 * u, maxW);
    }));
    y += title.length * lh + 30 * u;
    if (chips.length) rows.forEach((row, r) => {
      let cx = x;
      for (const { chip, w } of row) {
        fade(ctx, rise(local, 1 + r * 0.15), () => {
          box(ctx, cx, y, w, 62 * u, 31 * u, 'rgba(255,255,255,.17)');
          ctx.fillStyle = '#fff';
          font(env, 30, 800);
          ctx.fillText(chip, cx + 28 * u, y + 42 * u);
        });
        cx += w + 14 * u;
      }
      y += 80 * u;
    });
    if (state.price) fade(ctx, rise(local, 1.4), () => {
      font(env, 58, 800);
      const w = ctx.measureText(state.price).width + 72 * u, py = y + 14 * u + (1 - rise(local, 1.4)) * 40 * u;
      box(ctx, x, py, w, 104 * u, 22 * u, theme.accent);
      ctx.fillStyle = theme.onAccent;
      ctx.fillText(state.price, x + 36 * u, py + 72 * u);
    });
  },

  clip(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    const view = footage(env, s.clip.video, state.drone ? 1 : 1 + 0.07 * clamp(local / s.dur));
    if (view && s.clip.marks?.length) drawMarks(ctx, s.clip.marks, s.clip.video.currentTime, view, u);
    if (state.drone) {
      drawWatermark(ctx, state, W, H, u);
      if (s.clip === state.clips[0]) drawHeadline(ctx, state.title, local, u);
      nearby(env);
      return;
    }
    logo(env, 56 * u, 64 * u, 90);
    if (!state.title && !state.price) return;
    scrim(env, 0.66, 1, 0.8);
    const k = rise(local, 0.5), x = 64 * u - (1 - k) * 60 * u;
    fade(ctx, k, () => {
      font(env, 48, theme.headWeight, theme.head);
      const lines = wrap(ctx, state.title, Math.min(W - 128 * u, 1100 * u), 2);
      const priceY = H - 150 * u;
      ctx.fillStyle = '#fff';
      lines.forEach((line, i) => ctx.fillText(line, x, priceY - 26 * u - (lines.length - 1 - i) * 60 * u - (state.price ? 0 : -60 * u), W - 128 * u));
      if (!state.price) return;
      font(env, 38, 800);
      const w = ctx.measureText(state.price).width + 52 * u;
      box(ctx, x, priceY, w, 70 * u, 16 * u, theme.accent);
      ctx.fillStyle = theme.onAccent;
      ctx.fillText(state.price, x + 26 * u, priceY + 49 * u);
    });
  },

  map(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    const k = clamp(local / (s.dur * 0.7));
    ctx.save();
    ctx.filter = theme.map;
    drawMap(ctx, state.center, 11.5 + 4 * (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), W, H);
    ctx.restore();
    scrim(env, 0.55, 1, 0.55);
    const cx = W / 2, cy = H / 2, drop = rise(local, s.dur * 0.5, 0.6);
    for (let i = 0; i < 2 && drop; i++) {
      const p = (local * 0.7 + i / 2) % 1;
      fade(ctx, (1 - p) * drop * 0.45, () => {
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(cx, cy, (20 + p * 150) * u, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    fade(ctx, drop, () => homePin(env, cx, cy - (1 - drop) * 260 * u, 1));

    const show = rise(local, 0.6), w = Math.min(W - 96 * u, 900 * u), x = (W - w) / 2, h = 210 * u;
    const y = H - h - 70 * u + (1 - show) * 90 * u;
    fade(ctx, show, () => {
      box(ctx, x, y, w, h, 34 * u, theme.card, 40 * u);
      ctx.fillStyle = theme.accent;
      font(env, 26, 800);
      spaced(env, 'KONUM', x + 46 * u, y + 62 * u, 7);
      ctx.fillStyle = theme.ink;
      font(env, 46, theme.headWeight, theme.head);
      ctx.fillText(wrap(ctx, state.title || 'Merkezi konumda', w - 92 * u, 1)[0], x + 46 * u, y + 122 * u, w - 92 * u);
      ctx.fillStyle = theme.muted;
      font(env, 28, 500);
      const near = s.places.length ? `En yakın nokta ${formatDistance(Math.min(...s.places.map((p) => p.dist)))} uzaklıkta` : 'Haritada görüntüleyin';
      ctx.fillText(near, x + 46 * u, y + 170 * u, w - 92 * u);
    });
    attribution(env, W, 40 * u);
  },

  places(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    const { wide, mapW, mapH } = placesLayout(W, H);
    const zoom = fitZoom(state.center, s.places, mapW * 0.78, mapH * 0.72);
    const c = { x: mapW / 2, y: mapH / 2 };
    ctx.fillStyle = theme.card;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mapW + (wide ? 50 * u : 0), mapH + (wide ? 0 : 50 * u));
    ctx.clip();
    ctx.filter = theme.map;
    drawMap(ctx, state.center, zoom, mapW, mapH);
    ctx.filter = 'none';
    const pts = s.places.map((p) => screenPoint(p, state.center, zoom, mapW, mapH));
    pts.forEach((q, i) => {
      const k = rise(local, 0.5 + i * 0.6);
      if (!k) return;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6 * u;
      ctx.lineCap = 'round';
      ctx.setLineDash([2 * u, 18 * u]);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + (q.x - c.x) * k, c.y + (q.y - c.y) * k);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    pts.forEach((q, i) => {
      const k = rise(local, 0.9 + i * 0.6, 0.5);
      if (k) badge(env, s.places[i].cat.id, q.x, q.y, 36 * u * k);
    });
    homePin(env, c.x, c.y, rise(local, 0.2));
    ctx.restore();
    attribution(env, wide ? mapW - 50 * u : mapW, 40 * u);

    const px = wide ? mapW : 0, py = wide ? 0 : mapH;
    box(ctx, px, py, W - px + (wide ? 60 * u : 0), H - py + (wide ? 0 : 60 * u), 44 * u, theme.card, 40 * u);
    const x = px + 56 * u, w = W - px - 112 * u;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accent;
    font(env, 24, 800);
    spaced(env, 'YAKIN ÇEVRE', x, py + 64 * u, 6);
    ctx.fillStyle = theme.ink;
    font(env, 48, theme.headWeight, theme.head);
    ctx.fillText('Her şey elinizin altında', x, py + 124 * u, w);

    const top = py + 160 * u, rowH = Math.min(112 * u, (H - top - 30 * u) / s.places.length), size = rowH / u;
    s.places.forEach((p, i) => {
      const k = rise(local, 0.8 + i * 0.6, 0.6), y = top + rowH * i, mid = y + rowH / 2, rx = x + (1 - k) * 70 * u;
      fade(ctx, k, () => {
        if (i) { ctx.fillStyle = theme.line; ctx.fillRect(x, y, w, 2 * u); }
        const r = rowH * 0.34;
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.arc(rx + r, mid, r, 0, Math.PI * 2);
        ctx.fill();
        icon(env, p.cat.id, theme.onAccent, rx + r, mid, r * 1.1);
        font(env, Math.min(30, size * 0.3), 800);
        const dist = formatDistance(p.dist), dw = ctx.measureText(dist).width;
        ctx.fillStyle = theme.ink;
        ctx.textAlign = 'right';
        ctx.fillText(dist, x + w, mid + 10 * u);
        ctx.textAlign = 'left';
        const tx = rx + r * 2 + 24 * u, tw = w - r * 2 - 48 * u - dw;
        font(env, Math.min(32, size * 0.32), 800);
        ctx.fillText(p.name, tx, mid - rowH * 0.04, tw);
        ctx.fillStyle = theme.muted;
        font(env, Math.min(24, size * 0.24), 500);
        ctx.fillText(`Yürüyerek yaklaşık ${walkMinutes(p.dist)} dk`, tx, mid + rowH * 0.3, tw);
      });
    });
  },

  outro(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    footage(env, state.clips.at(-1)?.video, 1.05 + 0.05 * clamp(local / s.dur), { full: true, dim: 0.74 });
    ctx.textAlign = 'center';
    const cx = W / 2;
    let y = H / 2 - 230 * u;
    logo(env, cx, y - 190 * u, 150, true);
    fade(ctx, rise(local, 0.2), () => {
      ctx.fillStyle = '#fff';
      font(env, 68, theme.headWeight, theme.head);
      ctx.fillText('Yerinde görmek için', cx, y + 40 * u, W - 100 * u);
      ctx.fillText('bizi arayın', cx, y + 124 * u, W - 100 * u);
    });
    y += 200 * u;
    if (state.phone) fade(ctx, rise(local, 0.7), () => {
      font(env, 58, 800);
      const w = Math.min(W - 80 * u, ctx.measureText(state.phone).width + 190 * u), by = y + (1 - rise(local, 0.7)) * 50 * u;
      box(ctx, cx - w / 2, by, w, 128 * u, 64 * u, theme.accent, 30 * u);
      icon(env, 'telefon', theme.onAccent, cx - w / 2 + 76 * u, by + 64 * u, 54 * u);
      ctx.fillStyle = theme.onAccent;
      ctx.fillText(state.phone, cx + 40 * u, by + 85 * u, w - 170 * u);
    });
    y += 230 * u;
    fade(ctx, rise(local, 1.1), () => {
      ctx.fillStyle = '#fff';
      font(env, 52, 800);
      ctx.fillText(state.price, cx, y, W - 100 * u);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      font(env, 34, 500);
      ctx.fillText(state.contact, cx, y + 66 * u, W - 100 * u);
    });
  },
};
