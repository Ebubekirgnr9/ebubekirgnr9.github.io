import { CATEGORIES, CUSTOM, findNearby, searchAddress, parseCoords, formatDistance, distance } from './places.js';
import { buildTimeline, drawFrame, loadAssets, FORMATS } from './render.js';
import { play } from './player.js';

const $ = (id) => document.getElementById(id);
const FIELDS = ['title', 'price', 'desc', 'contact', 'phone', 'theme', 'format', 'maxClip', 'radius'];
const MAX_PLACES = 8;
const state = { clips: [], places: [], center: null, logo: null, music: null, origSound: true };
let running = null;

const canvas = $('canvas');
const status = (msg) => { $('status').textContent = msg; };

// Metin alanları tarayıcıda hatırlanır
const saved = JSON.parse(localStorage.getItem('videoStudio') || '{}');
for (const id of FIELDS) if (saved[id]) $(id).value = saved[id];

function readForm() {
  for (const id of FIELDS) state[id] = $(id).value;
  state.maxClip = Math.min(30, Math.max(2, +state.maxClip || 6));
  state.origSound = $('origSound').checked;
  localStorage.setItem('videoStudio', JSON.stringify(Object.fromEntries(FIELDS.map((id) => [id, $(id).value]))));
}

function still() {
  if (running) return;
  readForm();
  [canvas.width, canvas.height] = FORMATS[state.format];
  drawFrame(canvas.getContext('2d'), state, buildTimeline(state), 3.2);
}
for (const id of [...FIELDS, 'origSound']) $(id).addEventListener('input', still);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// ---- Videolar ----
function listClips() {
  $('clipList').replaceChildren(...state.clips.map((clip, i) => {
    const move = (to) => { state.clips.splice(i, 1); state.clips.splice(to, 0, clip); listClips(); };
    return el('li', {},
      el('span', { textContent: `${i + 1}. ${clip.name} (${Math.round(clip.video.duration || 0)} sn)` }),
      el('button', { type: 'button', textContent: '↑', title: 'Yukarı taşı', disabled: i === 0, onclick: () => move(i - 1) }),
      el('button', { type: 'button', textContent: '✕', title: 'Kaldır', onclick: () => { state.clips.splice(i, 1); URL.revokeObjectURL(clip.video.src); listClips(); still(); } }));
  }));
}

$('videos').addEventListener('change', async (e) => {
  for (const file of e.target.files) {
    const video = el('video', { preload: 'auto', playsInline: true, src: URL.createObjectURL(file) });
    const ok = await new Promise((done) => { video.onloadeddata = () => done(true); video.onerror = () => done(false); });
    if (ok) state.clips.push({ name: file.name, video });
    else status(`"${file.name}" açılamadı. MP4 (H.264) biçiminde dene.`);
  }
  e.target.value = '';
  listClips();
  still();
});

$('logo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  state.logo = null;
  if (file) {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await img.decode().then(() => { state.logo = img; }, () => status('Logo açılamadı.'));
  }
  still();
});

$('music').addEventListener('change', (e) => {
  const file = e.target.files[0];
  state.music = file ? new Audio(URL.createObjectURL(file)) : null;
});

// ---- Harita ve yakındaki yerler ----
const map = L.map('map').setView([39.0, 35.2], 5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, attribution: '© OpenStreetMap katkıcıları' }).addTo(map);
let marker, circle;

function setCenter(pos, zoom) {
  state.center = pos;
  state.places = [];
  adding = null;
  $('placeList').replaceChildren();
  marker?.remove();
  circle?.remove();
  marker = L.circleMarker([pos.lat, pos.lon], { radius: 9, color: '#e11d48', fillOpacity: 1 }).addTo(map);
  circle = L.circle([pos.lat, pos.lon], { radius: +$('radius').value, weight: 1 }).addTo(map);
  map.setView([pos.lat, pos.lon], zoom || map.getZoom());
}
let adding = null; // elle eklenecek yerin adı; sıradaki tıklama konumunu belirler
map.on('click', (e) => {
  const pos = { lat: e.latlng.lat, lon: e.latlng.wrap().lng };
  if (!adding) return setCenter(pos);
  const selected = state.places.filter((p) => p.selected).length < MAX_PLACES;
  state.places.unshift({ ...pos, name: adding, cat: CUSTOM, dist: distance(state.center, pos), selected });
  adding = null;
  listPlaces();
  status('Yer eklendi.');
});
$('addPlaceBtn').addEventListener('click', () => {
  if (!state.center) return status('Önce evin konumunu seç.');
  adding = $('placeName').value.trim();
  if (!adding) return status('Önce yerin adını yaz.');
  $('placeName').value = '';
  status(`Şimdi haritada "${adding}" yerine tıkla.`);
});
$('radius').addEventListener('change', () => circle?.setRadius(+$('radius').value));

async function search() {
  const query = $('search').value.trim();
  if (!query) return;
  try {
    status('Aranıyor…');
    const pos = parseCoords(query) || (await searchAddress(query));
    if (!pos) return status('Adres bulunamadı. Haritaya tıklayarak seçebilirsin.');
    setCenter(pos, 15);
    status('');
  } catch (err) { status(err.message); }
}
$('searchBtn').addEventListener('click', search);
$('search').addEventListener('keydown', (e) => e.key === 'Enter' && search());

function listPlaces() {
  $('placeList').replaceChildren(...state.places.map((p) => {
    const box = el('input', { type: 'checkbox', checked: p.selected, title: p.cat.label });
    box.onchange = () => {
      if (box.checked && state.places.filter((x) => x.selected).length >= MAX_PLACES) {
        box.checked = false;
        return status(`Videoda en fazla ${MAX_PLACES} yer gösterilebilir.`);
      }
      p.selected = box.checked;
    };
    const name = el('input', { type: 'text', value: p.name, ariaLabel: 'Yer adı', oninput: () => { p.name = name.value; } });
    return el('li', {}, box, el('em', { textContent: p.cat.label }), name, el('small', { textContent: formatDistance(p.dist) }));
  }));
}

$('nearbyBtn').addEventListener('click', async () => {
  if (!state.center) return status('Önce haritadan konum seç.');
  const center = state.center;
  $('nearbyBtn').disabled = true;
  status('Yakındaki yerler aranıyor…');
  try {
    const places = await findNearby(center, +$('radius').value);
    if (center !== state.center) return; // bu arada konum değişti
    // Başlangıçta her kategorinin en yakını seçili gelsin
    const nearest = CATEGORIES.map((c) => places.find((p) => p.cat === c)).filter(Boolean);
    nearest.sort((a, b) => distance(center, a) - distance(center, b)).slice(0, 6).forEach((p) => { p.selected = true; });
    state.places = places;
    listPlaces();
    status(places.length ? `${places.length} yer bulundu. Videoda görünecekleri işaretle.` : 'Bu yarıçapta yer bulunamadı.');
  } catch (err) {
    status(err.message);
  } finally {
    $('nearbyBtn').disabled = false;
  }
});

// ---- Önizleme ve dışa aktarma ----
async function run(record) {
  if (running) return;
  readForm();
  running = new AbortController();
  $('previewBtn').disabled = $('exportBtn').disabled = true;
  $('stopBtn').disabled = false;
  $('download').hidden = true;
  document.querySelector('.panel').inert = true;
  try {
    const blob = await play(canvas, state, { record, signal: running.signal, onStatus: status, onProgress: (p) => { $('progress').value = p; } });
    if (blob) {
      const link = $('download'), ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      URL.revokeObjectURL(link.href);
      link.href = URL.createObjectURL(blob);
      link.download = `${(state.title || 'tanitim').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.${ext}`;
      link.textContent = `Videoyu indir (${ext.toUpperCase()}, ${(blob.size / 1e6).toFixed(1)} MB)`;
      link.hidden = false;
      status('Video hazır.');
    } else status('Önizleme bitti.');
  } catch (err) {
    status(typeof err === 'string' ? err : err.message);
  } finally {
    running = null;
    $('previewBtn').disabled = $('exportBtn').disabled = false;
    $('stopBtn').disabled = true;
    document.querySelector('.panel').inert = false;
  }
}
$('previewBtn').addEventListener('click', () => run(false));
$('exportBtn').addEventListener('click', () => run(true));
$('stopBtn').addEventListener('click', () => running?.abort('Durduruldu.'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) running.abort('Sekme arka plana geçtiği için durduruldu. Sekme önde kalacak şekilde tekrar dene.');
});

// Açık/kapalı düğme grupları gizli <select> alanlarını yönetir
for (const group of document.querySelectorAll('[data-for]')) {
  const select = $(group.dataset.for);
  const mark = () => { for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.value === select.value)); };
  group.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    select.value = button.dataset.value;
    mark();
    still();
  });
  mark();
}

loadAssets().then(still);
