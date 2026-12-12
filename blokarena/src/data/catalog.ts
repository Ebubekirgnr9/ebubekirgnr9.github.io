export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type Slot = 'head' | 'armor' | 'weapon' | 'aura';
export type SkillId = 'ice' | 'shield' | 'double' | 'blast' | 'heal';
export type BoxTier = 'bronze' | 'silver' | 'legendary';
export type PowerupId = 'bomb' | 'single' | 'refresh';

export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Sıradan',
  rare: 'Nadir',
  epic: 'Epik',
  legendary: 'Efsanevi',
};
export const RARITY_COLOR: Record<Rarity, { main: string; dark: string; glow: string }> = {
  common: { main: '#8795A8', dark: '#5E6B7D', glow: '#B7C2D1' },
  rare: { main: '#3D8BD9', dark: '#2563A3', glow: '#8CC2F2' },
  epic: { main: '#7B61C9', dark: '#5440A0', glow: '#B6A4EE' },
  legendary: { main: '#F5B731', dark: '#C98A0A', glow: '#FFE08A' },
};

export const SLOT_LABEL: Record<Slot, string> = {
  head: 'Başlık',
  armor: 'Zırh',
  weapon: 'Silah',
  aura: 'Aura',
};
export const SLOTS: Slot[] = ['head', 'armor', 'weapon', 'aura'];

export interface Bonuses {
  /** Saldırı gücü %. */
  attackPct: number;
  /** Maksimum can. */
  maxHp: number;
  /** Skor çarpanı %. */
  scorePct: number;
}

export interface Price {
  currency: 'gold' | 'gems';
  amount: number;
}

export interface ItemDef {
  id: string;
  slot: Slot;
  name: string;
  rarity: Rarity;
  bonuses: Bonuses;
  price: Price;
  /** Karakter bileşenindeki görsel anahtarı. */
  visual: string;
  /** Seri eşyalar için [ana, vurgu, kenar] renkleri. */
  palette?: [string, string, string];
  series?: 'hero' | 'anime';
}

const b = (attackPct = 0, maxHp = 0, scorePct = 0): Bonuses => ({ attackPct, maxHp, scorePct });

import { SERIES_ITEMS } from './seriesItems';

export const ITEMS: ItemDef[] = [
  { id: 'head_cap', slot: 'head', name: 'Deri Başlık', rarity: 'common', bonuses: b(0, 10), price: { currency: 'gold', amount: 150 }, visual: 'cap' },
  { id: 'head_helmet', slot: 'head', name: 'Çelik Miğfer', rarity: 'rare', bonuses: b(0, 22), price: { currency: 'gold', amount: 520 }, visual: 'helmet' },
  { id: 'head_horns', slot: 'head', name: 'Boynuzlu Kask', rarity: 'epic', bonuses: b(8, 15), price: { currency: 'gems', amount: 70 }, visual: 'horns' },
  { id: 'head_crown', slot: 'head', name: 'Altın Taç', rarity: 'legendary', bonuses: b(10, 10, 12), price: { currency: 'gems', amount: 180 }, visual: 'crown' },
  { id: 'armor_tunic', slot: 'armor', name: 'Kumaş Tunik', rarity: 'common', bonuses: b(0, 15), price: { currency: 'gold', amount: 150 }, visual: 'tunic' },
  { id: 'armor_chain', slot: 'armor', name: 'Zincir Zırh', rarity: 'rare', bonuses: b(0, 28), price: { currency: 'gold', amount: 540 }, visual: 'chain' },
  { id: 'armor_plate', slot: 'armor', name: 'Safir Zırh', rarity: 'epic', bonuses: b(0, 42, 5), price: { currency: 'gems', amount: 80 }, visual: 'plate' },
  { id: 'armor_cape', slot: 'armor', name: 'Kraliyet Pelerini', rarity: 'legendary', bonuses: b(8, 60), price: { currency: 'gems', amount: 200 }, visual: 'cape' },
  { id: 'weapon_wood', slot: 'weapon', name: 'Tahta Kılıç', rarity: 'common', bonuses: b(5), price: { currency: 'gold', amount: 150 }, visual: 'wood' },
  { id: 'weapon_steel', slot: 'weapon', name: 'Çelik Kılıç', rarity: 'rare', bonuses: b(12), price: { currency: 'gold', amount: 560 }, visual: 'steel' },
  { id: 'weapon_flame', slot: 'weapon', name: 'Alev Kılıcı', rarity: 'epic', bonuses: b(20, 0, 4), price: { currency: 'gems', amount: 90 }, visual: 'flame' },
  { id: 'weapon_star', slot: 'weapon', name: 'Yıldız Asası', rarity: 'legendary', bonuses: b(28, 0, 8), price: { currency: 'gems', amount: 220 }, visual: 'star' },
  { id: 'aura_spark', slot: 'aura', name: 'Kıvılcım Aurası', rarity: 'common', bonuses: b(0, 0, 5), price: { currency: 'gold', amount: 150 }, visual: 'spark' },
  { id: 'aura_frost', slot: 'aura', name: 'Buz Halesi', rarity: 'rare', bonuses: b(0, 10, 8), price: { currency: 'gold', amount: 500 }, visual: 'frost' },
  { id: 'aura_emerald', slot: 'aura', name: 'Zümrüt Aura', rarity: 'epic', bonuses: b(0, 20, 12), price: { currency: 'gems', amount: 85 }, visual: 'emerald' },
  { id: 'aura_solar', slot: 'aura', name: 'Güneş Aurası', rarity: 'legendary', bonuses: b(10, 0, 20), price: { currency: 'gems', amount: 210 }, visual: 'solar' },
  { id: 'head_beanie', slot: 'head', name: 'Kışlık Bere', rarity: 'common', bonuses: b(0, 12), price: { currency: 'gold', amount: 200 }, visual: 'beanie' },
  { id: 'head_pirate', slot: 'head', name: 'Korsan Şapkası', rarity: 'rare', bonuses: b(6, 14), price: { currency: 'gold', amount: 650 }, visual: 'pirate' },
  { id: 'head_wizard', slot: 'head', name: 'Büyücü Şapkası', rarity: 'epic', bonuses: b(10, 8, 6), price: { currency: 'gems', amount: 75 }, visual: 'wizard' },
  { id: 'head_halo', slot: 'head', name: 'Melek Halesi', rarity: 'legendary', bonuses: b(6, 30, 10), price: { currency: 'gems', amount: 190 }, visual: 'halo' },
  { id: 'armor_redstar', slot: 'armor', name: 'Kırmızı Yıldız', rarity: 'common', bonuses: b(2, 12), price: { currency: 'gold', amount: 250 }, visual: 'redstar' },
  { id: 'armor_safari', slot: 'armor', name: 'Yeşil Safari', rarity: 'common', bonuses: b(0, 20), price: { currency: 'gold', amount: 300 }, visual: 'safari' },
  { id: 'armor_sport', slot: 'armor', name: 'Mavi Spor', rarity: 'rare', bonuses: b(4, 24), price: { currency: 'gold', amount: 620 }, visual: 'sport' },
  { id: 'armor_ninja', slot: 'armor', name: 'Ninja Kostümü', rarity: 'epic', bonuses: b(12, 20), price: { currency: 'gems', amount: 60 }, visual: 'ninja' },
  { id: 'armor_hero', slot: 'armor', name: 'Süper Kahraman', rarity: 'epic', bonuses: b(10, 35, 4), price: { currency: 'gems', amount: 100 }, visual: 'hero' },
  { id: 'armor_king', slot: 'armor', name: 'Altın Kral', rarity: 'legendary', bonuses: b(12, 55, 8), price: { currency: 'gems', amount: 240 }, visual: 'king' },
  { id: 'weapon_bat', slot: 'weapon', name: 'Beyzbol Sopası', rarity: 'common', bonuses: b(6), price: { currency: 'gold', amount: 200 }, visual: 'bat' },
  { id: 'weapon_axe', slot: 'weapon', name: 'Savaş Baltası', rarity: 'rare', bonuses: b(14), price: { currency: 'gold', amount: 640 }, visual: 'axe' },
  { id: 'weapon_hammer', slot: 'weapon', name: 'Fırtına Çekici', rarity: 'epic', bonuses: b(22, 0, 3), price: { currency: 'gems', amount: 95 }, visual: 'hammer' },
  { id: 'weapon_trident', slot: 'weapon', name: 'Okyanus Üçlüsü', rarity: 'legendary', bonuses: b(30, 10, 6), price: { currency: 'gems', amount: 250 }, visual: 'trident' },
  { id: 'aura_leaf', slot: 'aura', name: 'Yaprak Aurası', rarity: 'common', bonuses: b(0, 8, 4), price: { currency: 'gold', amount: 200 }, visual: 'leaf' },
  { id: 'aura_flame', slot: 'aura', name: 'Ateş Halkası', rarity: 'rare', bonuses: b(6, 0, 8), price: { currency: 'gold', amount: 580 }, visual: 'flamering' },
  { id: 'aura_violet', slot: 'aura', name: 'Mor Girdap', rarity: 'epic', bonuses: b(8, 12, 10), price: { currency: 'gems', amount: 80 }, visual: 'violet' },
  { id: 'aura_rainbow', slot: 'aura', name: 'Gökkuşağı', rarity: 'legendary', bonuses: b(8, 20, 20), price: { currency: 'gems', amount: 230 }, visual: 'rainbow' },
];

ITEMS.push(...SERIES_ITEMS);

const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const getItem = (id: string): ItemDef => {
  const it = ITEM_BY_ID.get(id);
  if (!it) throw new Error(`Bilinmeyen item: ${id}`);
  return it;
};

export interface SkillDef {
  id: SkillId;
  name: string;
  icon: string;
  color: string;
  /** Temel bekleme süresi (sn). Her seviye 1 sn kısaltır. */
  cooldown: number;
  unlockGold: number;
  maxLevel: number;
  describe: (level: number) => string;
}

export const SKILLS: SkillDef[] = [
  {
    id: 'ice', name: 'Buz Darbesi', icon: 'snow', color: '#3D8BD9', cooldown: 20, unlockGold: 0, maxLevel: 5,
    describe: (l) => `Tur sonu saldırına +${6 + 3 * l} ekstra hasar ekler.`,
  },
  {
    id: 'shield', name: 'Kalkan', icon: 'shield', color: '#16A36E', cooldown: 24, unlockGold: 0, maxLevel: 5,
    describe: () => 'Tur sonunda gelen hasarı %35 azaltır. Seviye arttıkça bekleme kısalır.',
  },
  {
    id: 'double', name: 'Çift Skor', icon: 'x2', color: '#F5B731', cooldown: 30, unlockGold: 400, maxLevel: 5,
    describe: (l) => `${9 + l} saniye boyunca bloklardan 2× skor kazanırsın.`,
  },
  {
    id: 'blast', name: 'Satır Patlatma', icon: 'bolt', color: '#E04636', cooldown: 18, unlockGold: 600, maxLevel: 5,
    describe: () => 'Tahtadaki en dolu satırı anında temizler. Seviye arttıkça bekleme kısalır.',
  },
  {
    id: 'heal', name: 'Şifa', icon: 'heart', color: '#C2417C', cooldown: 35, unlockGold: 800, maxLevel: 5,
    describe: (l) => `Anında ${8 + 4 * l} can yeniler.`,
  },
];
const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));
export const getSkill = (id: SkillId): SkillDef => SKILL_BY_ID.get(id)!;

export const MAX_SKILL_SLOTS = 3;
export const skillCooldown = (id: SkillId, level: number) => Math.max(6, getSkill(id).cooldown - (level - 1));
export const upgradeCost = (level: number) => ({ cards: level + 1, gold: 100 * level });

export interface BoxDef {
  tier: BoxTier;
  name: string;
  price: number;
  cards: number;
  gold: [number, number];
  /** Item nadirlik ağırlıkları [common, rare, epic, legendary]. */
  rarityWeights: [number, number, number, number];
  /** Kart türü ağırlıkları: altın, item, yetenek kartı. */
  kindWeights: [number, number, number];
  colors: { main: string; dark: string; light: string; glow: string };
}

export const BOXES: Record<BoxTier, BoxDef> = {
  bronze: {
    tier: 'bronze', name: 'Bronz Kutu', price: 400, cards: 2, gold: [80, 160],
    rarityWeights: [70, 26, 4, 0], kindWeights: [45, 35, 20],
    colors: { main: '#B8733A', dark: '#7D4A1F', light: '#E3A262', glow: '#F2C48D' },
  },
  silver: {
    tier: 'silver', name: 'Gümüş Kutu', price: 1200, cards: 3, gold: [200, 400],
    rarityWeights: [30, 45, 22, 3], kindWeights: [35, 40, 25],
    colors: { main: '#98A8BC', dark: '#5F6E82', light: '#D4DEEA', glow: '#E6EEF8' },
  },
  legendary: {
    tier: 'legendary', name: 'Efsanevi Kutu', price: 3500, cards: 4, gold: [600, 1200],
    rarityWeights: [0, 25, 50, 25], kindWeights: [25, 45, 30],
    colors: { main: '#F5B731', dark: '#B57F0A', light: '#FFE08A', glow: '#FFF1B8' },
  },
};
export const BOX_TIERS: BoxTier[] = ['bronze', 'silver', 'legendary'];

export const POWERUPS: Array<{ id: PowerupId; name: string; hint: string; price: number }> = [
  { id: 'bomb', name: 'Bomba', hint: 'Dokunduğun yerde 3×3 alanı temizler', price: 150 },
  { id: 'single', name: 'Tek Blok', hint: 'Seçtiğin 1 hücreyi kırar', price: 100 },
  { id: 'refresh', name: 'Yenile', hint: 'Alttaki 3 parçayı değiştirir', price: 120 },
];

export type EquippedMap = Record<Slot, string | null>;

export interface CharacterStats {
  maxHp: number;
  attackMult: number;
  scoreMult: number;
  power: number;
  bonuses: Bonuses;
}

export const BASE_HP = 100;

export function computeStats(equipped: EquippedMap, skillLevels: Partial<Record<SkillId, number>> = {}): CharacterStats {
  const bonuses: Bonuses = { attackPct: 0, maxHp: 0, scorePct: 0 };
  for (const slot of SLOTS) {
    const id = equipped[slot];
    if (!id) continue;
    const it = getItem(id);
    bonuses.attackPct += it.bonuses.attackPct;
    bonuses.maxHp += it.bonuses.maxHp;
    bonuses.scorePct += it.bonuses.scorePct;
  }
  const skillSum = Object.values(skillLevels).reduce<number>((a, v) => a + (v ?? 0), 0);
  const maxHp = BASE_HP + bonuses.maxHp;
  return {
    maxHp,
    attackMult: 1 + bonuses.attackPct / 100,
    scoreMult: 1 + bonuses.scorePct / 100,
    power: Math.round(maxHp + bonuses.attackPct * 2.2 + bonuses.scorePct * 1.6 + skillSum * 8),
    bonuses,
  };
}

export const levelFromXp = (xp: number) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 40));
export const xpForLevel = (level: number) => (level - 1) * (level - 1) * 40;
