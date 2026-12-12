import type { PowerupId } from '../data/catalog';
import { POWERUPS, levelFromXp } from '../data/catalog';
import { TOTAL_LEVELS } from '../game/levels';
import { getLevelConfig } from '../game/levels';
import { localStore, todayStr, yesterdayStr } from './local/store';
import type { GameService } from './types';

const s = () => localStore.get();

export const gameService: GameService = {
  subscribe: localStore.subscribe,
  getProfile: () => s().profile,
  getSolo: () => s().solo,
  getEndless: () => s().endless,
  getSettings: () => s().settings,
  getNotifications: () => s().notifications,

  async updateSettings(patch) {
    localStore.update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  },

  async setPlayerName(name) {
    const clean = name.trim().slice(0, 14) || 'Oyuncu';
    localStore.update((d) => ({ ...d, profile: { ...d.profile, name: clean } }));
  },

  async addCurrency({ gold = 0, gems = 0 }) {
    const p = s().profile;
    if (p.gold + gold < 0 || p.gems + gems < 0) return false;
    localStore.update((d) => ({
      ...d,
      profile: { ...d.profile, gold: d.profile.gold + gold, gems: d.profile.gems + gems },
    }));
    return true;
  },

  async completeLevel(level, stars, score) {
    const before = s().solo.stars[level] ?? 0;
    const cfg = getLevelConfig(level);
    const newBest = stars > before;
    const goldEarned = before === 0 ? cfg.goldReward + stars * 10 : newBest ? (stars - before) * 15 : 0;
    const unlockedNext = level === s().solo.unlocked && level < TOTAL_LEVELS;
    localStore.update((d) => ({
      ...d,
      profile: {
        ...d.profile,
        gold: d.profile.gold + goldEarned,
        xp: d.profile.xp + (before === 0 ? 20 : 4),
      },
      solo: {
        stars: { ...d.solo.stars, [level]: Math.max(before, stars) },
        bestScores: { ...d.solo.bestScores, [level]: Math.max(d.solo.bestScores[level] ?? 0, score) },
        unlocked: unlockedNext ? level + 1 : d.solo.unlocked,
      },
    }));
    return { newBest, starsBefore: before, starsAfter: Math.max(before, stars), goldEarned, unlockedNext };
  },

  async submitEndlessScore(score) {
    const e = s().endless;
    const today = todayStr();
    const dailyBase = e.dailyDate === today ? e.dailyBest : 0;
    const newDailyBest = score > dailyBase;
    const newAllTimeBest = score > e.allTimeBest;
    localStore.update((d) => ({
      ...d,
      endless: {
        allTimeBest: Math.max(d.endless.allTimeBest, score),
        dailyBest: Math.max(dailyBase, score),
        dailyDate: today,
      },
      profile: { ...d.profile, xp: d.profile.xp + Math.min(30, Math.floor(score / 100)) },
    }));
    return { newDailyBest, newAllTimeBest };
  },

  async usePowerup(id: PowerupId) {
    if (s().inventory.powerups[id] <= 0) return false;
    localStore.update((d) => ({
      ...d,
      inventory: { ...d.inventory, powerups: { ...d.inventory.powerups, [id]: d.inventory.powerups[id] - 1 } },
    }));
    return true;
  },

  async buyPowerup(id: PowerupId) {
    const price = POWERUPS.find((p) => p.id === id)!.price;
    if (s().profile.gold < price) return false;
    localStore.update((d) => ({
      ...d,
      profile: { ...d.profile, gold: d.profile.gold - price },
      inventory: { ...d.inventory, powerups: { ...d.inventory.powerups, [id]: d.inventory.powerups[id] + 1 } },
    }));
    return true;
  },

  async markNotificationsRead() {
    localStore.update((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }));
  },

  async touchDailyStreak() {
    const p = s().profile;
    const today = todayStr();
    if (p.lastLoginDate === today) return;
    const streak = p.lastLoginDate === yesterdayStr() ? p.streak + 1 : 1;
    localStore.update((d) => ({ ...d, profile: { ...d.profile, streak, lastLoginDate: today } }));
  },

  async resetAll() {
    localStore.reset();
  },
};

export { levelFromXp };
