import type { ItemDef, Rarity, Slot } from './catalog';

/**
 * Seri eşyalar: "Kahraman Serisi" (süper kahraman esintili) ve "Anime Serisi" (anime tarzı).
 * Tüm isimler ve tasarımlar özgündür; mevcut marka/karakterlerin kopyası değildir.
 */
type Pal = [string, string, string];
type Spec = [name: string, visual: string, palette: Pal, rarity: Rarity];

const RI: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };

const HEAD_HP = [10, 20, 30, 40];
const HEAD_ATK = [0, 4, 8, 10];
const ARMOR_HP = [14, 28, 40, 58];
const ARMOR_ATK = [0, 2, 8, 10];
const WEAPON_ATK = [5, 12, 20, 28];
const WEAPON_SCORE = [0, 0, 4, 8];
const AURA_SCORE = [5, 8, 12, 20];
const AURA_HP = [0, 10, 16, 20];
const AURA_ATK = [0, 0, 6, 10];

function price(rarity: Rarity, i: number) {
  switch (rarity) {
    case 'common': return { currency: 'gold' as const, amount: 220 + (i % 5) * 30 };
    case 'rare': return { currency: 'gold' as const, amount: 600 + (i % 4) * 60 };
    case 'epic': return { currency: 'gems' as const, amount: 60 + (i % 4) * 10 };
    default: return { currency: 'gems' as const, amount: 180 + (i % 4) * 20 };
  }
}

function bonuses(slot: Slot, r: number) {
  switch (slot) {
    case 'head': return { attackPct: HEAD_ATK[r]!, maxHp: HEAD_HP[r]!, scorePct: 0 };
    case 'armor': return { attackPct: ARMOR_ATK[r]!, maxHp: ARMOR_HP[r]!, scorePct: 0 };
    case 'weapon': return { attackPct: WEAPON_ATK[r]!, maxHp: 0, scorePct: WEAPON_SCORE[r]! };
    default: return { attackPct: AURA_ATK[r]!, maxHp: AURA_HP[r]!, scorePct: AURA_SCORE[r]! };
  }
}

function build(series: 'hero' | 'anime', slot: Slot, specs: Spec[]): ItemDef[] {
  return specs.map(([name, visual, palette, rarity], i) => ({
    id: `${series}_${slot}_${i + 1}`,
    slot,
    name,
    rarity,
    bonuses: bonuses(slot, RI[rarity]),
    price: price(rarity, i),
    visual,
    palette,
    series,
  }));
}

// ---------------------------------------------------------------- KAHRAMAN SERİSİ (50)
const HERO_HEAD: Spec[] = [
  ['Kızıl Şimşek Maskesi', 'mask', ['#D63B2B', '#FFD25E', '#7D1F15'], 'common'],
  ['Gece Gözcüsü Başlığı', 'cowl', ['#2A2F3A', '#5B6B7F', '#11141B'], 'rare'],
  ['Demir Dahi Miğferi', 'helmet2', ['#C0392B', '#F5B731', '#7D2113'], 'epic'],
  ['Yıldız Muhafızı Başlığı', 'cowl', ['#2F7BD0', '#F4F8FC', '#1B5499'], 'rare'],
  ['Zümrüt Savaşçı Maskesi', 'mask', ['#16A36E', '#0F2138', '#0A6B48'], 'common'],
  ['Kozmik Miğfer', 'helmet2', ['#7B61C9', '#49D3D8', '#3A2A78'], 'epic'],
  ['Altın Kanat Miğferi', 'wingedhelm', ['#F5B731', '#FFFFFF', '#B9810A'], 'legendary'],
  ['Elektrik Maskesi', 'mask', ['#F5D031', '#2A2F3A', '#B98F0A'], 'common'],
  ['Buz Muhafızı Başlığı', 'cowl', ['#8CC2F2', '#F4F8FC', '#3D8BD9'], 'rare'],
  ['Gölge Kedi Maskesi', 'mask', ['#1F2229', '#C9D4E0', '#000000'], 'rare'],
  ['Atlantis Tacı', 'crownp', ['#1FA3A8', '#BFF3F5', '#0F6E72'], 'epic'],
  ['Evren Hâkimi Tacı', 'crownp', ['#7B61C9', '#FFD25E', '#3A2A78'], 'legendary'],
];
const HERO_ARMOR: Spec[] = [
  ['Kızıl Şimşek Kostümü', 'suitbolt', ['#D63B2B', '#FFD25E', '#7D1F15'], 'common'],
  ['Gece Gözcüsü Zırhı', 'suit', ['#2A2F3A', '#F5B731', '#11141B'], 'rare'],
  ['Demir Dahi Zırhı', 'armorh', ['#C0392B', '#F5B731', '#49D3D8'], 'epic'],
  ['Yıldız Muhafızı Kostümü', 'suitstar', ['#2F7BD0', '#D63B2B', '#F4F8FC'], 'rare'],
  ['Zümrüt Savaşçı Kostümü', 'suit', ['#16A36E', '#0F2138', '#A5F0CF'], 'common'],
  ['Kozmik Kahraman', 'suitcape', ['#7B61C9', '#49D3D8', '#FFD25E'], 'epic'],
  ['Altın Zırhlı Dev', 'armorh', ['#F5B731', '#B9810A', '#FFFFFF'], 'legendary'],
  ['Elektrik Kostümü', 'suitbolt', ['#F5D031', '#2A2F3A', '#FFFFFF'], 'common'],
  ['Buz Muhafızı Kostümü', 'suitstar', ['#8CC2F2', '#3D8BD9', '#FFFFFF'], 'rare'],
  ['Gölge Kedi Kostümü', 'suit', ['#1F2229', '#C9D4E0', '#5B6B7F'], 'rare'],
  ['Okyanus Kralı Pelerini', 'suitcape', ['#1FA3A8', '#F5B731', '#BFF3F5'], 'epic'],
  ['Hız Ustası Kostümü', 'suitbolt', ['#C0392B', '#FFD25E', '#FFFFFF'], 'epic'],
  ['Evren Hâkimi Pelerini', 'suitcape', ['#4A2F9A', '#F5B731', '#FFD25E'], 'legendary'],
];
const HERO_WEAPON: Spec[] = [
  ['Yıldız Kalkanı', 'roundshield', ['#2F7BD0', '#D63B2B', '#F4F8FC'], 'rare'],
  ['Kızıl Kalkan', 'roundshield', ['#D63B2B', '#F4F8FC', '#7D1F15'], 'common'],
  ['Altın Kalkan', 'roundshield', ['#F5B731', '#FFE9A8', '#B9810A'], 'legendary'],
  ['Plazma Tabancası', 'blaster', ['#5B6B7F', '#49D3D8', '#2A2F3A'], 'common'],
  ['Foton Topu', 'blaster', ['#C0392B', '#FFD25E', '#7D1F15'], 'rare'],
  ['Evren Topu', 'blaster', ['#7B61C9', '#E6DEFC', '#3A2A78'], 'epic'],
  ['Şimşek Asası', 'staffp', ['#F5D031', '#FFFFFF', '#B98F0A'], 'rare'],
  ['Kozmik Asa', 'staffp', ['#7B61C9', '#49D3D8', '#3A2A78'], 'epic'],
  ['Gök Gürültüsü Çekici', 'warhammer', ['#5B6B7F', '#49D3D8', '#2A2F3A'], 'epic'],
  ['Dev Savaş Çekici', 'warhammer', ['#C9D4E0', '#F5B731', '#667689'], 'rare'],
  ['Muhafız Mızrağı', 'spear', ['#1FA3A8', '#BFF3F5', '#0F6E72'], 'common'],
  ['Işık Kılıcı', 'bigsword', ['#2F7BD0', '#9CF3FF', '#1B5499'], 'epic'],
  ['Evren Kılıcı', 'bigsword', ['#F5B731', '#FFFFFF', '#B9810A'], 'legendary'],
];
const HERO_AURA: Spec[] = [
  ['Kızıl Enerji', 'energyring', ['#D63B2B', '#FF8A7A', '#7D1F15'], 'common'],
  ['Mavi Enerji', 'energyring', ['#2F7BD0', '#9CC8F5', '#1B5499'], 'common'],
  ['Altın Enerji', 'energyring', ['#F5B731', '#FFE9A8', '#B9810A'], 'rare'],
  ['Zümrüt Enerji', 'energyring', ['#16A36E', '#A5F0CF', '#0A6B48'], 'rare'],
  ['Sarı Yıldırım', 'lightning', ['#F5D031', '#FFFFFF', '#B98F0A'], 'rare'],
  ['Mor Yıldırım', 'lightning', ['#7B61C9', '#E6DEFC', '#3A2A78'], 'epic'],
  ['Mavi Yıldırım', 'lightning', ['#3D8BD9', '#BFE0FA', '#1B5499'], 'epic'],
  ['Alev Zırhı', 'flamesp', ['#E04636', '#F5B731', '#7D1F15'], 'epic'],
  ['Mavi Alev', 'flamesp', ['#3D8BD9', '#9CF3FF', '#1B5499'], 'legendary'],
  ['Kozmik Toz', 'cosmic', ['#4A2F9A', '#FFD25E', '#B6A4EE'], 'epic'],
  ['Galaksi Girdabı', 'cosmic', ['#1FA3A8', '#F4F8FC', '#7B61C9'], 'legendary'],
  ['Evren Küreleri', 'orbs', ['#F5B731', '#FFFFFF', '#B9810A'], 'legendary'],
];

// ---------------------------------------------------------------- ANİME SERİSİ (50)
const ANIME_HEAD: Spec[] = [
  ['Turuncu Savaşçı Saçı', 'spiky', ['#F08A2A', '#FFD25E', '#B35A0A'], 'common'],
  ['Mavi Çift Kuyruk', 'twintail', ['#3FB6C4', '#E04636', '#1B7F8C'], 'rare'],
  ['Gümüş Kılıç Ustası Saçı', 'spiky', ['#D7DEE8', '#8795A8', '#5B6B7F'], 'rare'],
  ['Sakura Çift Kuyruk', 'twintail', ['#F29AC0', '#FFFFFF', '#C25A88'], 'common'],
  ['Mavi Ninja Alın Bandı', 'forehead', ['#2F5FB3', '#C9D4E0', '#1B3A78'], 'common'],
  ['Kızıl Ninja Alın Bandı', 'forehead', ['#C0392B', '#C9D4E0', '#7D1F15'], 'rare'],
  ['Kedi Kulaklı Bant', 'catears', ['#F29AC0', '#FFD1E3', '#C25A88'], 'common'],
  ['Tilki Kulaklı Başlık', 'catears', ['#F08A2A', '#FFF1D6', '#B35A0A'], 'rare'],
  ['Altın Süper Saç', 'spiky', ['#FFD25E', '#FFF1B8', '#B9810A'], 'legendary'],
  ['Mor Büyücü Saçı', 'spiky', ['#7B61C9', '#B6A4EE', '#3A2A78'], 'epic'],
  ['Tavşan Kulağı', 'bunny', ['#F7F0E4', '#F29AC0', '#CFC4AE'], 'epic'],
  ['Ateş Ruhu Saçı', 'spiky', ['#E04636', '#F5B731', '#7D1F15'], 'legendary'],
];
const ANIME_ARMOR: Spec[] = [
  ['Okul Üniforması', 'uniform', ['#2C4A6E', '#F4F8FC', '#E04636'], 'common'],
  ['Denizci Okul Kıyafeti', 'sailor', ['#F4F8FC', '#2C4A6E', '#E04636'], 'common'],
  ['Kırmızı Kimono', 'kimono', ['#C0392B', '#F5B731', '#FFD25E'], 'rare'],
  ['Mavi Kimono', 'kimono', ['#2F5FB3', '#F4F8FC', '#9CC8F5'], 'rare'],
  ['Savaşçı Pelerini', 'coat', ['#2A2F3A', '#E04636', '#C9D4E0'], 'epic'],
  ['Turuncu Dövüşçü Takımı', 'suit', ['#F08A2A', '#2F5FB3', '#FFD25E'], 'common'],
  ['Büyücü Cüppesi', 'robe', ['#4A2F9A', '#FFD25E', '#B6A4EE'], 'epic'],
  ['Yeşil Cüppe', 'robe', ['#16A36E', '#F4F8FC', '#A5F0CF'], 'rare'],
  ['Gece Mavisi Palto', 'coat', ['#1B3A78', '#9CC8F5', '#F4F8FC'], 'rare'],
  ['Sakura Kimonosu', 'kimono', ['#F29AC0', '#FFFFFF', '#C25A88'], 'epic'],
  ['Altın Savaş Cüppesi', 'robe', ['#F5B731', '#B9810A', '#FFFFFF'], 'legendary'],
  ['Hayalet Avcı Paltosu', 'coat', ['#F4F8FC', '#2A2F3A', '#E04636'], 'epic'],
  ['Ejderha Kimonosu', 'kimono', ['#0F2138', '#F5B731', '#E04636'], 'legendary'],
];
const ANIME_WEAPON: Spec[] = [
  ['Kırmızı Katana', 'katana', ['#7D1F15', '#E8EEF5', '#F5B731'], 'rare'],
  ['Gece Katanası', 'katana', ['#2A2F3A', '#C9D4E0', '#7B61C9'], 'epic'],
  ['Ay Katanası', 'katana', ['#4A5666', '#F4F8FC', '#9CC8F5'], 'common'],
  ['Altın Katana', 'katana', ['#B9810A', '#FFF1B8', '#FFD25E'], 'legendary'],
  ['Dev Kılıç', 'bigsword', ['#5B6B7F', '#E8EEF5', '#2A2F3A'], 'rare'],
  ['Ejderha Kılıcı', 'bigsword', ['#16A36E', '#A5F0CF', '#0A6B48'], 'epic'],
  ['Ruh Tırpanı', 'scythe', ['#2A2F3A', '#B6A4EE', '#7B61C9'], 'epic'],
  ['Gümüş Tırpan', 'scythe', ['#8795A8', '#F4F8FC', '#5B6B7F'], 'common'],
  ['Yıldız Değneği', 'wand', ['#F29AC0', '#FFD25E', '#C25A88'], 'rare'],
  ['Ay Değneği', 'wand', ['#7B61C9', '#F4F8FC', '#3A2A78'], 'common'],
  ['Orman Yayı', 'bowp', ['#6E8B4A', '#F7F0E4', '#4A6330'], 'rare'],
  ['Işık Yayı', 'bowp', ['#F5B731', '#FFF1B8', '#B9810A'], 'legendary'],
  ['Rüzgâr Mızrağı', 'spear', ['#3FB6C4', '#F4F8FC', '#1B7F8C'], 'epic'],
];
const ANIME_AURA: Spec[] = [
  ['Sakura Yaprakları', 'petals', ['#F29AC0', '#FFD1E3', '#C25A88'], 'common'],
  ['Beyaz Yapraklar', 'petals', ['#F4F8FC', '#CFE2F5', '#9CC8F5'], 'common'],
  ['Kırmızı Yapraklar', 'petals', ['#E04636', '#FF8A7A', '#7D1F15'], 'rare'],
  ['Altın Yapraklar', 'petals', ['#F5B731', '#FFF1B8', '#B9810A'], 'epic'],
  ['Rüzgâr Dansı', 'wind', ['#3FB6C4', '#E6F9FB', '#1B7F8C'], 'common'],
  ['Fırtına Girdabı', 'wind', ['#7B61C9', '#E6DEFC', '#3A2A78'], 'rare'],
  ['Zümrüt Rüzgâr', 'wind', ['#16A36E', '#A5F0CF', '#0A6B48'], 'epic'],
  ['Ruh Alevi', 'flamesp', ['#3D8BD9', '#E6F4FF', '#1B5499'], 'rare'],
  ['Kızıl Alev Ruhu', 'flamesp', ['#E04636', '#FFD25E', '#7D1F15'], 'epic'],
  ['Savaşçı Yıldırımı', 'lightning', ['#F5D031', '#FFFFFF', '#B98F0A'], 'epic'],
  ['Efsane Enerji', 'energyring', ['#FFD25E', '#FFFFFF', '#E04636'], 'legendary'],
  ['Sonsuz Gökyüzü', 'cosmic', ['#2F5FB3', '#F29AC0', '#FFD25E'], 'legendary'],
];

export const SERIES_ITEMS: ItemDef[] = [
  ...build('hero', 'head', HERO_HEAD), ...build('hero', 'armor', HERO_ARMOR),
  ...build('hero', 'weapon', HERO_WEAPON), ...build('hero', 'aura', HERO_AURA),
  ...build('anime', 'head', ANIME_HEAD), ...build('anime', 'armor', ANIME_ARMOR),
  ...build('anime', 'weapon', ANIME_WEAPON), ...build('anime', 'aura', ANIME_AURA),
];
