// Videonun üzerine çizilen drone tarzı öğeler: yazı, iğne, bina çerçevesi, başlık, filigran.
import { positionAt } from './track.js';

const HEAD = "'Montserrat', system-ui, sans-serif";
const clamp = (x) => Math.min(1, Math.max(0, x));
const back = (x) => { const k = clamp(x) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2; };

function shadowText(ctx, str, x, y, u) {
  ctx.shadowColor = 'rgba(0,0,0,.65)';
  ctx.shadowBlur = 14 * u;
  ctx.shadowOffsetY = 4 * u;
  ctx.fillStyle = '#fff';
  ctx.fillText(str, x, y);
  ctx.shadowColor = 'transparent';
}

// view: videonun tuvaldeki yeri { x, y, w } — koordinatlar genişliğe göre
export function drawMarks(ctx, marks, t, view, u) {
  const order = { outline: 0, pin: 1, label: 2 };
  for (const mark of [...marks].sort((a, b) => order[a.type] - order[b.type])) {
    const pos = positionAt(mark, t);
    if (!pos) continue;
    const pts = pos.map(([x, y]) => [view.x + x * view.w, view.y + y * view.w]);
    const age = t - mark.track.start, left = mark.track.end - t;
    ctx.save();
    ctx.globalAlpha *= clamp(Math.min(age / 0.3, left / 0.2) + 0.05);
    if (mark.type === 'outline') outline(ctx, pts, age, u);
    else if (mark.type === 'pin') pin(ctx, pts[0], age, u);
    else label(ctx, mark.text, pts[0], age, u);
    ctx.restore();
  }
}

function outline(ctx, pts, age, u) {
  const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); };
  const draw = clamp(age / 0.9);
  const length = pts.reduce((s, p, i) => s + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0);
  ctx.lineJoin = 'round';
  path();
  ctx.fillStyle = `rgba(40,140,255,${0.14 * draw})`;
  ctx.fill();
  ctx.setLineDash([length * draw, length]);
  ctx.shadowColor = '#1e90ff';
  for (const [width, color, blur] of [[12, 'rgba(30,144,255,.75)', 36], [5, '#9bd4ff', 14]]) {
    path();
    ctx.lineWidth = width * u;
    ctx.strokeStyle = color;
    ctx.shadowBlur = blur * u * (1 + 0.25 * Math.sin(age * 4));
    ctx.stroke();
  }
}

function pin(ctx, [x, y], age, u) {
  const r = 30 * u * back(age / 0.5), bob = Math.sin(age * 3) * 8 * u;
  if (r <= 0) return;
  const cy = y - r * 1.9 + bob;
  ctx.shadowColor = 'rgba(0,0,0,.4)';
  ctx.shadowBlur = 14 * u;
  ctx.fillStyle = '#e11d2e';
  ctx.beginPath();
  ctx.arc(x, cy, r, Math.PI * 0.8, Math.PI * 0.2);
  ctx.lineTo(x, cy + r * 1.9);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

// İki satıra bölünebilen, büyük harfli yer adı
function twoLines(str) {
  const words = str.toLocaleUpperCase('tr').split(/\s+/).filter(Boolean);
  if (words.join(' ').length <= 18 || words.length < 2) return [words.join(' ')];
  let best = 1, diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (d < diff) { diff = d; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function label(ctx, text, [x, y], age, u) {
  const k = back(age / 0.45), size = 40 * u;
  ctx.translate(x, y);
  ctx.scale(Math.max(0.01, k), Math.max(0.01, k));
  ctx.font = `800 ${size}px ${HEAD}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = twoLines(text);
  lines.forEach((line, i) => shadowText(ctx, line, 0, (i - (lines.length - 1) / 2) * size * 1.08, u));
}

export function drawHeadline(ctx, text, age, u) {
  if (!text || age > 4) return;
  const size = 68 * u;
  ctx.save();
  ctx.font = `800 ${size}px ${HEAD}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const lines = [];
  for (const word of text.toLocaleUpperCase('tr').split(/\s+/)) {
    const next = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && ctx.measureText(next).width < 620 * u) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  lines.forEach((line, i) => {
    ctx.save();
    ctx.globalAlpha *= clamp((age - i * 0.15) / 0.4) * clamp((4 - age) / 0.4);
    shadowText(ctx, line, 50 * u - (1 - back((age - i * 0.15) / 0.5)) * 80 * u, 44 * u + i * size * 1.08, u);
    ctx.restore();
  });
  ctx.restore();
}

export function drawWatermark(ctx, state, W, H, u) {
  ctx.save();
  ctx.globalAlpha *= 0.35;
  if (state.logo) {
    const k = Math.min((140 * u) / state.logo.height, (W * 0.3) / state.logo.width);
    ctx.drawImage(state.logo, (W - state.logo.width * k) / 2, (H - state.logo.height * k) / 2, state.logo.width * k, state.logo.height * k);
  } else if (state.contact) {
    ctx.font = `800 ${46 * u}px ${HEAD}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = `${10 * u}px`;
    shadowText(ctx, state.contact.toLocaleUpperCase('tr'), W / 2, H / 2, u);
  }
  ctx.restore();
}
