import {
  BOXES, ITEMS, MAX_SKILL_SLOTS, RARITY_ORDER, SKILLS, getItem, getSkill, upgradeCost,
  type BoxTier, type Rarity, type SkillId, type Slot,
} from '../data/catalog';
import { mulberry32, type Rng } from '../game/rng';
import { localStore } from './local/store';
import type { BoxReward, InventoryService, SaveData } from './types';

const s = () => localStore.get();

function weightedIndex(rng: Rng, weights: readonly number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i]!;
    if (x < 0) return i;
  }
  return 0;
}

const duplicateGold: Record<Rarity, number> = { common: 40, rare: 120, epic: 300, legendary: 700 };

export const inventoryService: InventoryService = {
  subscribe: localStore.subscribe,
  getInventory: () => s().inventory,

  async buyItem(itemId) {
    const it = getItem(itemId);
    const d = s();
    if (d.inventory.ownedItems.includes(itemId)) return { ok: false, reason: 'Bu eşyaya zaten sahipsin.' };
    const have = it.price.currency === 'gold' ? d.profile.gold : d.profile.gems;
    if (have < it.price.amount) {
      return { ok: false, reason: it.price.currency === 'gold' ? 'Yeterli altının yok.' : 'Yeterli elmasın yok.' };
    }
    localStore.update((x) => ({
      ...x,
      profile: {
        ...x.profile,
        gold: x.profile.gold - (it.price.currency === 'gold' ? it.price.amount : 0),
        gems: x.profile.gems - (it.price.currency === 'gems' ? it.price.amount : 0),
      },
      inventory: { ...x.inventory, ownedItems: [...x.inventory.ownedItems, itemId] },
    }));
    return { ok: true };
  },

  async equip(itemId) {
    const it = getItem(itemId);
    if (!s().inventory.ownedItems.includes(itemId)) return false;
    localStore.update((x) => ({
      ...x,
      inventory: { ...x.inventory, equipped: { ...x.inventory.equipped, [it.slot]: itemId } },
    }));
    return true;
  },

  async setCharacter(id: string) {
    localStore.update((x) => ({ ...x, inventory: { ...x.inventory, character: id } }));
  },

  async unequip(slot: Slot) {
    localStore.update((x) => ({
      ...x,
      inventory: { ...x.inventory, equipped: { ...x.inventory.equipped, [slot]: null } },
    }));
  },

  async unlockSkill(id) {
    const def = getSkill(id);
    const d = s();
    if ((d.inventory.skillLevels[id] ?? 0) > 0) return { ok: false, reason: 'Yetenek zaten açık.' };
    const cards = d.inventory.skillCards[id] ?? 0;
    if (cards < 1 && d.profile.gold < def.unlockGold) return { ok: false, reason: 'Yeterli altının yok.' };
    const useCard = cards >= 1;
    localStore.update((x) => ({
      ...x,
      profile: { ...x.profile, gold: x.profile.gold - (useCard ? 0 : def.unlockGold) },
      inventory: {
        ...x.inventory,
        skillLevels: { ...x.inventory.skillLevels, [id]: 1 },
        skillCards: { ...x.inventory.skillCards, [id]: useCard ? cards - 1 : cards },
      },
    }));
    return { ok: true };
  },

  async upgradeSkill(id) {
    const def = getSkill(id);
    const d = s();
    const lvl = d.inventory.skillLevels[id] ?? 0;
    if (lvl < 1) return { ok: false, reason: 'Önce yeteneği aç.' };
    if (lvl >= def.maxLevel) return { ok: false, reason: 'Yetenek en üst seviyede.' };
    const cost = upgradeCost(lvl);
    if ((d.inventory.skillCards[id] ?? 0) < cost.cards) return { ok: false, reason: `${cost.cards} yetenek kartı gerekli.` };
    if (d.profile.gold < cost.gold) return { ok: false, reason: 'Yeterli altının yok.' };
    localStore.update((x) => ({
      ...x,
      profile: { ...x.profile, gold: x.profile.gold - cost.gold },
      inventory: {
        ...x.inventory,
        skillLevels: { ...x.inventory.skillLevels, [id]: lvl + 1 },
        skillCards: { ...x.inventory.skillCards, [id]: (x.inventory.skillCards[id] ?? 0) - cost.cards },
      },
    }));
    return { ok: true };
  },

  async setEquippedSkills(ids: SkillId[]) {
    const inv = s().inventory;
    const clean = ids.filter((id, i) => ids.indexOf(id) === i && (inv.skillLevels[id] ?? 0) > 0);
    if (clean.length > MAX_SKILL_SLOTS) return false;
    localStore.update((x) => ({ ...x, inventory: { ...x.inventory, equippedSkills: clean } }));
    return true;
  },

  async buyBox(tier: BoxTier) {
    const price = BOXES[tier].price;
    if (s().profile.gold < price) return { ok: false, reason: 'Yeterli altının yok.' };
    localStore.update((x) => ({
      ...x,
      profile: { ...x.profile, gold: x.profile.gold - price },
      inventory: { ...x.inventory, boxes: { ...x.inventory.boxes, [tier]: x.inventory.boxes[tier] + 1 } },
    }));
    return { ok: true };
  },

  async grantBox(tier) {
    localStore.update((x) => ({
      ...x,
      inventory: { ...x.inventory, boxes: { ...x.inventory.boxes, [tier]: x.inventory.boxes[tier] + 1 } },
    }));
  },

  async openBox(tier) {
    const d0 = s();
    if (d0.inventory.boxes[tier] <= 0) return null;
    const def = BOXES[tier];
    const rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const rewards: BoxReward[] = [];
    // Çakışmaları kutu içinde de takip etmek için yerel kopya
    const owned = new Set(d0.inventory.ownedItems);
    const levels = { ...d0.inventory.skillLevels };
    for (let i = 0; i < def.cards; i++) {
      const kind = weightedIndex(rng, def.kindWeights);
      if (kind === 0) {
        const [lo, hi] = def.gold;
        rewards.push({ kind: 'gold', amount: Math.round((lo + rng() * (hi - lo)) / 10) * 10 });
      } else if (kind === 1) {
        const rarity = RARITY_ORDER[weightedIndex(rng, def.rarityWeights)]!;
        const pool = ITEMS.filter((it) => it.rarity === rarity);
        const item = pool[Math.floor(rng() * pool.length)]!;
        const duplicate = owned.has(item.id);
        owned.add(item.id);
        rewards.push({ kind: 'item', itemId: item.id, duplicate, compensation: duplicate ? duplicateGold[item.rarity] : 0 });
      } else {
        const skill = SKILLS[Math.floor(rng() * SKILLS.length)]!;
        const count = tier === 'legendary' ? 2 : 1;
        const unlocked = (levels[skill.id] ?? 0) === 0;
        if (unlocked) levels[skill.id] = 1;
        rewards.push({ kind: 'skillCard', skillId: skill.id, count, unlocked });
      }
    }
    localStore.update((x): SaveData => {
      let gold = x.profile.gold;
      const ownedItems = [...x.inventory.ownedItems];
      const skillLevels = { ...x.inventory.skillLevels };
      const skillCards = { ...x.inventory.skillCards };
      for (const r of rewards) {
        if (r.kind === 'gold') gold += r.amount;
        else if (r.kind === 'item') {
          if (r.duplicate) gold += r.compensation;
          else if (!ownedItems.includes(r.itemId)) ownedItems.push(r.itemId);
        } else {
          if (r.unlocked && (skillLevels[r.skillId] ?? 0) === 0) {
            skillLevels[r.skillId] = 1;
            if (r.count > 1) skillCards[r.skillId] = (skillCards[r.skillId] ?? 0) + (r.count - 1);
          } else {
            skillCards[r.skillId] = (skillCards[r.skillId] ?? 0) + r.count;
          }
        }
      }
      return {
        ...x,
        profile: { ...x.profile, gold },
        inventory: {
          ...x.inventory,
          ownedItems,
          skillLevels,
          skillCards,
          boxes: { ...x.inventory.boxes, [tier]: x.inventory.boxes[tier] - 1 },
        },
      };
    });
    return rewards;
  },
};
