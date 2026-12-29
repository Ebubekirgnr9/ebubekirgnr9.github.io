// Konum, mesafe ve yakındaki yerler (OpenStreetMap: Overpass + Nominatim).
// İleride Google Places'a geçmek için yalnızca bu dosyayı değiştirmek yeterli.

export const CATEGORIES = [
  { id: 'okul', label: 'Okul', tags: [['amenity', 'school|university|kindergarten']] },
  { id: 'saglik', label: 'Sağlık', tags: [['amenity', 'hospital|clinic|pharmacy']] },
  { id: 'market', label: 'Market', tags: [['shop', 'supermarket']] },
  { id: 'ulasim', label: 'Ulaşım', tags: [['railway', 'station|tram_stop'], ['highway', 'bus_stop'], ['amenity', 'ferry_terminal|bus_station']] },
  { id: 'park', label: 'Park', tags: [['leisure', 'park']] },
  { id: 'avm', label: 'AVM', tags: [['shop', 'mall']] },
  { id: 'ibadet', label: 'Cami', tags: [['amenity', 'place_of_worship']] },
  { id: 'yemek', label: 'Restoran / Kafe', tags: [['amenity', 'restaurant|cafe']] },
];
export const CUSTOM = { id: 'diger', label: 'Diğer' };

export function distance(a, b) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Kuş uçuşu mesafeden tahmini yürüme süresi (yol payı 1.3, dakikada 80 m)
export const walkMinutes = (m) => Math.max(1, Math.round((m * 1.3) / 80));
export const formatDistance = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

export function parseCoords(text) {
  const m = text.match(/(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/) || text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export async function searchAddress(text) {
  const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=tr&q=' + encodeURIComponent(text);
  const res = await fetch(url);
  if (!res.ok) throw new Error('Adres servisi yanıt vermedi (' + res.status + ')');
  const [hit] = await res.json();
  return hit ? { lat: +hit.lat, lon: +hit.lon } : null;
}

export async function findNearby(center, radius) {
  const around = `(around:${radius},${center.lat},${center.lon})`;
  const parts = CATEGORIES.flatMap((c) => c.tags.map(([k, v]) => `nwr["${k}"~"^(${v})$"]["name"]${around};`));
  let res;
  try {
    res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: new URLSearchParams({ data: `[out:json][timeout:25];(${parts.join('')});out center 600;` }),
    });
  } catch {
    throw new Error('Yer arama servisine ulaşılamadı. Biraz sonra tekrar dene ya da yerleri elle ekle.');
  }
  if (!res.ok) throw new Error('Harita servisi şu an yoğun (' + res.status + '). Biraz sonra tekrar dene.');
  return toPlaces(center, (await res.json()).elements);
}

export function toPlaces(center, elements) {
  const seen = new Set();
  const places = [];
  for (const el of elements) {
    const tags = el.tags || {};
    const cat = CATEGORIES.find((c) => c.tags.some(([k, v]) => v.split('|').includes(tags[k])));
    const pos = { lat: el.lat ?? el.center?.lat, lon: el.lon ?? el.center?.lon };
    if (!cat || !tags.name || pos.lat == null) continue;
    places.push({ ...pos, name: tags.name, cat, dist: distance(center, pos), selected: false });
  }
  places.sort((a, b) => a.dist - b.dist);
  const perCat = {};
  return places.filter((p) => {
    const key = p.cat.id + p.name.toLocaleLowerCase('tr');
    if (seen.has(key)) return false;
    seen.add(key);
    perCat[p.cat.id] = (perCat[p.cat.id] || 0) + 1;
    return perCat[p.cat.id] <= 5;
  });
}
