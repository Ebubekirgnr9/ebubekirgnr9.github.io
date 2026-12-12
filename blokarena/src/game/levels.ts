import { createEmptyBoard, weightsForProgress, type TierWeights } from './engine';
import { hashSeed, mulberry32 } from './rng';
import { BOARD_SIZE, type Board } from './types';

export const TOTAL_LEVELS = 1000;
export const CHAPTER_COUNT = 20;
export const LEVELS_PER_CHAPTER = 50;

export const CHAPTER_NAMES: readonly string[] = [
  'Acemi Meydanı', 'Sakin Vadi', 'Bakır Tepeler', 'Kristal Mağara', 'Rüzgâr Köprüsü',
  'Gümüş Liman', 'Akik Çölü', 'Buzul Geçidi', 'Orman Kalesi', 'Zümrüt Göl',
  'Kor Vadisi', 'Gölge Kule', 'Taş Labirent', 'Fırtına Burcu', 'Altın Saray',
  'Kadim Tapınak', 'Yıldız Gözlem', 'Kara Kale', 'Efsane Zirvesi', 'Son Meydan Okuma',
];

export interface LevelConfig {
  level: number;
  chapter: number; // 1..20
  indexInChapter: number; // 1..50
  /** 1★ hedef skoru (seviyeyi geçmek için gereken). */
  target: number;
  /** [1★, 2★, 3★] skor eşikleri. */
  stars: readonly [number, number, number];
  weights: TierWeights;
  iceCount: number;
  stoneCount: number;
  seed: number;
  goldReward: number;
  /** Zorluk etiketi. */
  difficulty: 'Kolay' | 'Orta' | 'Zor' | 'Uzman' | 'Efsane';
}

const round50 = (n: number) => Math.round(n / 50) * 50;

export function chapterOf(level: number) {
  return Math.floor((level - 1) / LEVELS_PER_CHAPTER) + 1;
}

export function getLevelConfig(level: number): LevelConfig {
  if (!Number.isInteger(level) || level < 1 || level > TOTAL_LEVELS) {
    throw new RangeError(`Geçersiz seviye: ${level}`);
  }
  const progress = (level - 1) / (TOTAL_LEVELS - 1);
  const target = round50(350 + 120 * Math.pow(level, 0.62));
  const iceCount = level >= 40 ? Math.min(14, 2 + Math.floor((level - 40) / 45)) : 0;
  const stoneCount = level >= 150 ? Math.min(10, 1 + Math.floor((level - 150) / 60)) : 0;
  const difficulty =
    progress < 0.12 ? 'Kolay' : progress < 0.35 ? 'Orta' : progress < 0.65 ? 'Zor' : progress < 0.9 ? 'Uzman' : 'Efsane';
  return {
    level,
    chapter: chapterOf(level),
    indexInChapter: ((level - 1) % LEVELS_PER_CHAPTER) + 1,
    target,
    stars: [target, round50(target * 1.4), round50(target * 1.9)],
    weights: weightsForProgress(progress),
    iceCount,
    stoneCount,
    seed: hashSeed(level, 7919, 31),
    goldReward: 20 + Math.floor(level / 10) * 2,
    difficulty,
  };
}

/** Seviyenin başlangıç tahtası: önceden yerleştirilmiş buz / taş engelleri. Deterministik. */
export function buildLevelBoard(cfg: LevelConfig): Board {
  const board = createEmptyBoard();
  const rng = mulberry32(hashSeed(cfg.level, 104729, 5));
  const rowCount = new Array<number>(BOARD_SIZE).fill(0);
  const colCount = new Array<number>(BOARD_SIZE).fill(0);
  const place = (type: 'ice' | 'stone', hp: number, count: number) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < 400) {
      const r = Math.floor(rng() * BOARD_SIZE);
      const c = Math.floor(rng() * BOARD_SIZE);
      if (board[r]![c]!.type !== 'empty') continue;
      if (rowCount[r]! >= 4 || colCount[c]! >= 4) continue;
      board[r]![c] = { type, color: 0, hp };
      rowCount[r]!++;
      colCount[c]!++;
      placed++;
    }
  };
  place('stone', 2, cfg.stoneCount);
  place('ice', 1, cfg.iceCount);
  return board;
}

/** 1-3 yıldız. Skor 1★ eşiğinin altındaysa 0. */
export function starsForScore(cfg: LevelConfig, score: number): 0 | 1 | 2 | 3 {
  if (score >= cfg.stars[2]) return 3;
  if (score >= cfg.stars[1]) return 2;
  if (score >= cfg.stars[0]) return 1;
  return 0;
}
