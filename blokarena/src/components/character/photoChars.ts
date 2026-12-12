/** Görselli karakterler. Koordinatlar, kırpılmış görselin 0–1 aralığındaki oranlarıdır. */
export interface PhotoChar {
  id: string;
  name: string;
  /** assets/art içindeki dosya adı */
  art: string;
  /** genişlik / yükseklik */
  ar: number;
  /** [merkez x, merkez y, kafa genişliği] */
  head: [number, number, number];
  /** silah eli [x, y] */
  hand: [number, number];
  /** kostüm kutusu [x, y, genişlik, yükseklik] */
  torso: [number, number, number, number];
}

export const PHOTO_CHARS: PhotoChar[] = [
  { id: 'mascot', name: 'Mira', art: 'mascot', ar: 0.5503, head: [0.446, 0.181, 0.554], hand: [0.862, 0.495], torso: [0.234, 0.343, 0.48, 0.264] },
  { id: 'kaan', name: 'Kaan', art: 'char_kaan', ar: 0.4322, head: [0.516, 0.151, 0.654], hand: [0.974, 0.645], torso: [0.277, 0.297, 0.512, 0.273] },
  { id: 'deniz', name: 'Deniz', art: 'char_deniz', ar: 0.4154, head: [0.485, 0.217, 0.671], hand: [0.989, 0.533], torso: [0.206, 0.348, 0.671, 0.297] },
  { id: 'ayse', name: 'Ayşe', art: 'char_ayse', ar: 0.4779, head: [0.581, 0.188, 0.571], hand: [0.974, 0.55], torso: [0.305, 0.287, 0.531, 0.282] },
  { id: 'zeynep', name: 'Zeynep', art: 'char_zeynep', ar: 0.5395, head: [0.543, 0.185, 0.518], hand: [0.909, 0.628], torso: [0.355, 0.329, 0.384, 0.299] },
];

export const DEFAULT_CHAR = 'mascot';
export const getPhotoChar = (id?: string | null): PhotoChar => PHOTO_CHARS.find((c) => c.id === id) ?? PHOTO_CHARS[0]!;
/** Bir kimlikten (rakip vb.) sabit bir karakter seçer. */
export function charForId(id: string, avoid?: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const list = PHOTO_CHARS.filter((c) => c.id !== avoid);
  return list[h % list.length]!.id;
}
