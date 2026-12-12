import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SaveData } from '../types';

const KEY = 'blokarena.save.v1';
const VERSION = 1;

export function todayStr(d = new Date()): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayStr(d);
}

/** İlk açılışta yüklenen örnek oyuncu profili (test kolaylığı için). */
export function createSampleSave(): SaveData {
  const stars: Record<number, number> = {};
  const bestScores: Record<number, number> = {};
  const pattern = [3, 3, 2, 3, 1, 2, 3, 3, 2, 1, 3, 2];
  pattern.forEach((s, i) => {
    stars[i + 1] = s;
    bestScores[i + 1] = 500 + i * 160;
  });
  return {
    version: VERSION,
    profile: {
      id: 'me',
      name: 'Oyuncu',
      avatarColor: '#E04636',
      xp: 1500,
      gold: 1800,
      gems: 160,
      trophies: 120,
      streak: 3,
      lastLoginDate: todayStr(),
    },
    solo: { stars, bestScores, unlocked: 13 },
    endless: { allTimeBest: 3420, dailyBest: 840, dailyDate: todayStr() },
    settings: { theme: 'light', haptics: true },
    inventory: {
      ownedItems: [
        'head_cap', 'armor_tunic', 'weapon_wood', 'aura_spark',
        'head_helmet', 'weapon_steel', 'aura_emerald',
      ],
      equipped: { head: 'head_cap', armor: 'armor_tunic', weapon: 'weapon_wood', aura: 'aura_spark' },
      skillLevels: { ice: 2, shield: 1 },
      skillCards: { double: 1, ice: 2, blast: 1 },
      equippedSkills: ['ice', 'shield'],
      boxes: { bronze: 1, silver: 1, legendary: 0 },
      powerups: { bomb: 3, single: 3, refresh: 3 },
    },
    notifications: [
      { id: 'n1', title: 'Kutular hazır!', body: 'Bronz ve Gümüş kutuların açılmayı bekliyor.', createdAt: Date.now() - 60_000, read: false },
      { id: 'n2', title: 'Efe seni düelloya davet etti', body: '1v1 Arena sekmesinden Arkadaşlar listesine göz at.', createdAt: Date.now() - 3_600_000, read: false },
      { id: 'n3', title: 'Günlük seri', body: '3 gündür üst üste oynuyorsun. Böyle devam!', createdAt: Date.now() - 86_400_000, read: true },
    ],
  };
}

type Listener = () => void;

class LocalStore {
  private state: SaveData = createSampleSave();
  private listeners = new Set<Listener>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  ready = false;

  async init(): Promise<void> {
    if (this.ready) return;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveData;
        if (parsed.version === VERSION) this.state = parsed;
      }
    } catch {
      // Bozuk kayıt: örnek profille devam.
    }
    this.ready = true;
    this.emit();
  }

  get = (): SaveData => this.state;

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  update(fn: (s: SaveData) => SaveData): void {
    this.state = fn(this.state);
    this.emit();
    this.schedulePersist();
  }

  reset(): void {
    this.state = createSampleSave();
    this.emit();
    this.schedulePersist();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  private schedulePersist() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(this.state)).catch(() => undefined);
    }, 150);
  }
}

export const localStore = new LocalStore();
