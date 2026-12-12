import {
  BOXES, ITEMS, RARITY_ORDER, SKILLS, SLOTS, computeStats, levelFromXp,
  type EquippedMap, type SkillId,
} from '../data/catalog';
import { matchRewards } from '../game/battle';
import { mulberry32, hashSeed, type Rng } from '../game/rng';
import { localStore } from './local/store';
import type { Friend, MatchmakingService, MatchSettlement, Opponent } from './types';

const NAMES = ['Kaan', 'Zeynep', 'Mert', 'Elif', 'Baran', 'Defne', 'Arda', 'Selin', 'Emir', 'Ayşe', 'Yiğit', 'Ceren', 'Onur', 'İpek', 'Tuna'];
const TITLES = ['Usta', 'Gölge', 'Şampiyon', 'Çaylak', 'Kral', 'Avcı', 'Fırtına', 'Kurt'];

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('İptal edildi', 'AbortError'));
    });
  });

function buildOpponent(rng: Rng, id: string, name: string, targetPower: number, trophies: number): Opponent {
  // Rakibin ekipmanını hedef güce yakın rarity ile rastgele seç
  const rarityCap = targetPower > 190 ? 3 : targetPower > 150 ? 2 : 1;
  const equipped: EquippedMap = { head: null, armor: null, weapon: null, aura: null };
  for (const slot of SLOTS) {
    const r = RARITY_ORDER[Math.min(rarityCap, Math.floor(rng() * (rarityCap + 1)))]!;
    const pool = ITEMS.filter((i) => i.slot === slot && i.rarity === r);
    equipped[slot] = pool[0]?.id ?? null;
  }
  const skills = (['ice', 'shield', 'double', 'blast', 'heal'] as SkillId[]).sort(() => rng() - 0.5).slice(0, 3);
  const skillLevels = Object.fromEntries(skills.map((s) => [s, 1 + Math.floor(rng() * 3)]));
  const stats = computeStats(equipped, skillLevels);
  return {
    id,
    name,
    level: Math.max(1, Math.round(targetPower / 18 + rng() * 3)),
    trophies,
    loadout: { equipped, skills, skillLevels },
    maxHp: stats.maxHp,
    attackMult: stats.attackMult,
    scoreMult: stats.scoreMult,
    aiPower: Math.round((0.75 + rng() * 0.5 + (targetPower - 120) / 400) * 100) / 100,
  };
}

function myPower(): number {
  const inv = localStore.get().inventory;
  return computeStats(inv.equipped, inv.skillLevels).power;
}

function randomOpponent(seed: number): Opponent {
  const rng = mulberry32(seed);
  const name = `${NAMES[Math.floor(rng() * NAMES.length)]} ${TITLES[Math.floor(rng() * TITLES.length)]}`;
  const my = localStore.get().profile.trophies;
  return buildOpponent(rng, `bot_${seed}`, name, myPower() + (rng() - 0.4) * 50, Math.max(0, Math.round(my + (rng() - 0.5) * 80)));
}

const FRIENDS: Friend[] = [
  { id: 'f1', name: 'Efe', online: true, level: 7, trophies: 210, lastSeen: 'Şimdi çevrimiçi' },
  { id: 'f2', name: 'Defne', online: true, level: 9, trophies: 340, lastSeen: 'Şimdi çevrimiçi' },
  { id: 'f3', name: 'Kaan', online: false, level: 5, trophies: 95, lastSeen: '2 saat önce' },
  { id: 'f4', name: 'Selin', online: true, level: 6, trophies: 160, lastSeen: 'Şimdi çevrimiçi' },
  { id: 'f5', name: 'Mert', online: false, level: 11, trophies: 480, lastSeen: 'Dün' },
];

const rooms = new Map<string, { hostName: string }>();

const genCode = () => String(Math.floor(100000 + Math.random() * 900000));

export const matchmakingService: MatchmakingService = {
  async getFriends() {
    await sleep(150);
    return FRIENDS;
  },

  async findQuickMatch() {
    await sleep(1400 + Math.random() * 1000);
    return randomOpponent((Date.now() & 0xffffff) + 1);
  },

  async createRoom() {
    await sleep(250);
    let code = genCode();
    while (rooms.has(code)) code = genCode();
    rooms.set(code, { hostName: localStore.get().profile.name });
    return { code, hostName: localStore.get().profile.name };
  },

  async waitForGuest(code, signal) {
    await sleep(3500, signal);
    rooms.delete(code);
    return randomOpponent(hashSeed(Number(code), Date.now() & 0xffff));
  },

  async joinRoom(code) {
    await sleep(700);
    if (!/^\d{6}$/.test(code)) return { ok: false, reason: 'Oda kodu 6 haneli olmalı.' };
    if (rooms.has(code) && rooms.get(code)!.hostName === localStore.get().profile.name) {
      return { ok: false, reason: 'Kendi odana katılamazsın.' };
    }
    // Sahte arka uç: 000000 dışındaki her geçerli kod bir odaya çıkar.
    if (code === '000000') return { ok: false, reason: 'Böyle bir oda bulunamadı.' };
    return { ok: true, opponent: randomOpponent(Number(code)) };
  },

  async invite(friendId) {
    await sleep(900);
    const f = FRIENDS.find((x) => x.id === friendId);
    if (!f) return { ok: false, reason: 'Arkadaş bulunamadı.' };
    if (!f.online) return { ok: false, reason: `${f.name} şu an çevrimdışı.` };
    const rng = mulberry32(hashSeed(f.id.charCodeAt(1), f.level));
    const opp = buildOpponent(rng, f.id, f.name, 70 + f.level * 12, f.trophies);
    opp.level = f.level;
    return { ok: true, opponent: opp };
  },

  async reportResult(summary): Promise<MatchSettlement> {
    const rng = mulberry32((Date.now() & 0xfffff) + 3);
    const rw = matchRewards(summary.won, summary.rounds, summary.hpLeftPct, rng);
    const before = localStore.get().profile;
    const trophiesDelta = Math.max(-before.trophies, rw.trophies);
    const xp = summary.won ? 40 : 15;
    localStore.update((d) => ({
      ...d,
      profile: {
        ...d.profile,
        trophies: d.profile.trophies + trophiesDelta,
        gold: d.profile.gold + rw.gold,
        xp: d.profile.xp + xp,
      },
      inventory: rw.boxTier
        ? { ...d.inventory, boxes: { ...d.inventory.boxes, [rw.boxTier]: d.inventory.boxes[rw.boxTier] + 1 } }
        : d.inventory,
    }));
    return { trophiesDelta, gold: rw.gold, xp, boxTier: rw.boxTier };
  },
};

export { levelFromXp, BOXES, SKILLS };
