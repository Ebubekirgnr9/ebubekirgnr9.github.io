// Sahne sırası ve çizimi: açılış → videolar → harita → yakındaki yerler → kapanış
import { drawMap, screenPoint, fitZoom } from './mapdraw.js';
import { walkMinutes, formatDistance } from './places.js';

export const FORMATS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
export const FADE = 0.6;
export const THEMES = {
  modern: { bg: ['#0f172a', '#1e3a8a'], panel: 'rgba(15,23,42,.86)', text: '#ffffff', accent: '#38bdf8', font: "'Segoe UI', system-ui, sans-serif" },
  luks: { bg: ['#0b0b0b', '#2a2113'], panel: 'rgba(12,10,6,.88)', text: '#f6efdd', accent: '#d4af37', font: "Georgia, 'Times New Roman', serif" },
  enerjik: { bg: ['#7c3aed', '#db2777'], panel: 'rgba(76,29,149,.9)', text: '#ffffff', accent: '#facc15', font: "'Trebuchet MS', system-ui, sans-serif" },
};

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;

export function buildTimeline(state) {
  const scenes = [{ type: 'intro', dur: 3.5 }];
  for (const clip of state.clips) scenes.push({ type: 'clip', clip, dur: Math.max(1.5, Math.min(clip.video.duration || state.maxClip, state.maxClip)) });
  if (state.center) {
    scenes.push({ type: 'map', dur: 5 });
    const places = state.places.filter((p) => p.selected);
    if (places.length) scenes.push({ type: 'places', places, dur: 4 + places.length * 0.9 });
  }
  scenes.push({ type: 'outro', dur: 4.5 });
  let t = 0;
  for (const s of scenes) { s.start = t; t += s.dur - FADE; }
  return { scenes, duration: t + FADE };
}

export function drawFrame(ctx, state, timeline, t) {
  const { width: W, height: H } = ctx.canvas;
  const env = { ctx, state, W, H, u: Math.min(W, H) / 1080, theme: THEMES[state.theme] };
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  for (const s of timeline.scenes) {
    const local = t - s.start;
    if (local < 0 || local > s.dur) continue;
    ctx.save();
    ctx.globalAlpha = s.start === 0 ? 1 : clamp(local / FADE);
    DRAW[s.type](env, s, local);
    ctx.restore();
  }
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Ortalanmış, aşağıdan yukarı beliren metin; bir sonraki satırın y'sini döndürür
function text(env, str, y, size, { color = env.theme.text, delay = 0, local = 9, weight = 700, width = env.W * 0.86 } = {}) {
  if (!str) return y;
  const { ctx, W, u, theme } = env, k = ease((local - delay) / 0.7), px = size * u;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.font = `${weight} ${px}px ${theme.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  for (const line of wrap(ctx, str, width)) {
    ctx.fillText(line, W / 2, y + (1 - k) * 40 * u, width);
    y += px * 1.25;
  }
  ctx.restore();
  return y + 14 * u;
}

function background({ ctx, W, H, u, theme }, local) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, theme.bg[0]);
  g.addColorStop(1, theme.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha *= 0.12;
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 4 * u;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W * 0.85, H * 0.12, (180 + i * 130 + local * 30) * u, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function accentBar({ ctx, W, u, theme }, y, local) {
  const w = 220 * u * ease((local - 0.3) / 0.8);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(W / 2 - w / 2, y, w, 8 * u);
}

function logo({ ctx, W, u, state }, y, maxH) {
  const img = state.logo;
  if (!img) return;
  const k = Math.min((maxH * u) / img.height, (W * 0.5) / img.width);
  ctx.drawImage(img, W / 2 - (img.width * k) / 2, y, img.width * k, img.height * k);
}

function attribution({ ctx, W, H, u, theme }) {
  ctx.save();
  ctx.font = `${22 * u}px ${theme.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const label = '© OpenStreetMap katkıcıları';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.fillRect(W - ctx.measureText(label).width - 20 * u, H - 36 * u, W, 36 * u);
  ctx.fillStyle = '#222';
  ctx.fillText(label, W - 10 * u, H - 6 * u);
  ctx.restore();
}

function pin({ ctx, u, theme }, x, y, r, label) {
  ctx.save();
  ctx.fillStyle = theme.accent;
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 4 * u;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = `700 ${r * 1.1}px ${theme.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111';
  ctx.fillText(label, x, y + r * 0.05);
  ctx.restore();
}

const DRAW = {
  intro(env, s, local) {
    const { H, u, state } = env;
    background(env, local);
    logo(env, H * 0.14, 240);
    accentBar(env, H * 0.38, local);
    let y = text(env, state.title || 'Yeni İlan', H * 0.38 + 40 * u, 84, { local, delay: 0.3 });
    y = text(env, state.desc, y, 40, { local, delay: 0.8, weight: 400 });
    text(env, state.price, y + 20 * u, 70, { local, delay: 1.2, color: env.theme.accent });
  },

  clip(env, s, local) {
    const { ctx, W, H, u, state, theme } = env, v = s.clip.video;
    const vw = v.videoWidth || W, vh = v.videoHeight || H;
    const cover = Math.max(W / vw, H / vh), contain = Math.min(W / vw, H / vh);
    const zoom = 1 + 0.06 * clamp(local / s.dur);
    const draw = (k) => ctx.drawImage(v, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k);
    ctx.save();
    // En-boy oranı çok farklıysa bulanık arka plan üstünde tam göster
    if (cover / contain > 1.35) {
      ctx.filter = `blur(${30 * u}px) brightness(.5)`;
      draw(cover * 1.1);
      ctx.filter = 'saturate(1.12) contrast(1.05)';
      draw(contain * zoom);
    } else {
      ctx.filter = 'saturate(1.12) contrast(1.05)';
      draw(cover * zoom);
    }
    ctx.restore();
    if (!state.title && !state.price) return;
    const k = ease((local - 0.4) / 0.7), boxH = 170 * u, y = H - boxH - 90 * u + (1 - k) * 60 * u;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = theme.panel;
    ctx.fillRect(40 * u, y, W - 80 * u, boxH);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(40 * u, y, 12 * u, boxH);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `700 ${46 * u}px ${theme.font}`;
    ctx.fillText(state.title, 80 * u, y + boxH * 0.34, W - 160 * u);
    ctx.fillStyle = theme.accent;
    ctx.font = `700 ${42 * u}px ${theme.font}`;
    ctx.fillText(state.price, 80 * u, y + boxH * 0.72, W - 160 * u);
    ctx.restore();
  },

  map(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    const k = clamp(local / (s.dur * 0.75));
    drawMap(ctx, state.center, 11 + 4.5 * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2), W, H);
    const drop = ease((local - s.dur * 0.6) / 0.6);
    if (drop > 0) {
      const y = H / 2 - (1 - drop) * 300 * u;
      ctx.save();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6 * u;
      ctx.globalAlpha *= 1 - (local % 1);
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, (30 + (local % 1) * 90) * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      pin(env, W / 2, y, 34 * u, '★');
    }
    ctx.fillStyle = theme.panel;
    ctx.fillRect(0, 0, W, 180 * u);
    text(env, 'Konum', 50 * u, 64, { local, delay: 0.2 });
    attribution(env);
  },

  places(env, s, local) {
    const { ctx, W, H, u, state, theme } = env;
    const n = s.places.length, wide = W > H;
    // Harita ile liste yan yana (yatay) veya üst üste (dikey/kare)
    const mapW = wide ? Math.round(W * 0.56) : W;
    const mapH = wide ? H : Math.round(H * (H > W ? 0.55 : 0.5));
    background(env, local);
    const zoom = fitZoom(state.center, s.places, mapW * 0.82, mapH * 0.78);
    const c = { x: mapW / 2, y: mapH / 2 };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mapW, mapH);
    ctx.clip();
    drawMap(ctx, state.center, zoom, mapW, mapH);
    const pts = s.places.map((p) => screenPoint(p, state.center, zoom, mapW, mapH));
    pts.forEach((q, i) => {
      const k = ease((local - 0.6 - i * 0.9) / 0.7);
      if (!k) return;
      ctx.strokeStyle = theme.bg[1];
      ctx.lineWidth = 6 * u;
      ctx.setLineDash([16 * u, 12 * u]);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + (q.x - c.x) * k, c.y + (q.y - c.y) * k);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    pts.forEach((q, i) => {
      const k = ease((local - 1.1 - i * 0.9) / 0.4);
      if (k) pin(env, q.x, q.y, 28 * u * k, String(i + 1));
    });
    pin(env, c.x, c.y, 36 * u, '★');
    attribution(env);
    ctx.restore();

    const listX = wide ? mapW : 0, listY = wide ? 0 : mapH;
    const listW = W - listX, listH = H - listY;
    const head = 90 * u, rowH = Math.min(96 * u, (listH - head - 20 * u) / n);
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${42 * u}px ${theme.font}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText('Yakınımızda neler var?', listX + 40 * u, listY + 50 * u, listW - 80 * u);
    s.places.forEach((p, i) => {
      const k = ease((local - 0.9 - i * 0.9) / 0.5), y = listY + head + rowH * i + rowH / 2, x = listX + 40 * u - (1 - k) * 80 * u;
      ctx.save();
      ctx.globalAlpha *= k;
      pin(env, x + 24 * u, y, Math.min(26 * u, rowH * 0.36), String(i + 1));
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.min(34 * u, rowH * 0.42)}px ${theme.font}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(`${p.cat.icon} ${p.name}`, x + 66 * u, y - rowH * 0.18, listW - 130 * u);
      ctx.font = `400 ${Math.min(27 * u, rowH * 0.32)}px ${theme.font}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(`${formatDistance(p.dist)} · yürüyerek yaklaşık ${walkMinutes(p.dist)} dk`, x + 66 * u, y + rowH * 0.25, listW - 130 * u);
      ctx.restore();
    });
  },

  outro(env, s, local) {
    const { H, u, state } = env;
    background(env, local);
    logo(env, H * 0.14, 240);
    let y = text(env, state.price, H * 0.36, 90, { local, delay: 0.2, color: env.theme.accent });
    accentBar(env, y + 10 * u, local);
    y = text(env, 'Hemen arayın', y + 60 * u, 56, { local, delay: 0.5 });
    y = text(env, state.phone, y, 72, { local, delay: 0.9 });
    text(env, state.contact, y + 20 * u, 44, { local, delay: 1.3, weight: 400 });
  },
};
