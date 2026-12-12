import { mulberry32, hashSeed, type Rng } from './rng';

export const ROUND_SECONDS = 60;
export const BASE_HP = 100;
export const MAX_ROUNDS = 9;

export interface DamageInput {
  winnerScore: number;
  loserScore: number;
  /** Saldıranın saldırı çarpanı (1 + item bonusu). */
  attackMultiplier: number;
  /** Buz Darbesi gibi ekstra düz hasar. */
  bonusDamage: number;
  /** Savunanın kalkanı aktif mi? */
  shielded: boolean;
}

export interface DamageResult {
  damage: number;
  critical: boolean;
  shieldReduced: number;
}

export const SHIELD_REDUCTION = 0.35;
export const TIE_DAMAGE = 6;

/**
 * Skor farkına göre hasar. Fark oranı (0..1) ve mutlak fark büyüdükçe hasar artar.
 * Örnek: 700 vs 450 → ~ -34; 900 vs 300 → KRİTİK ~ -52.
 */
export function computeDamage(input: DamageInput): DamageResult {
  const { winnerScore, loserScore, attackMultiplier, bonusDamage, shielded } = input;
  const diff = Math.max(0, winnerScore - loserScore);
  const ratio = winnerScore > 0 ? diff / winnerScore : 0;
  const critical = ratio >= 0.5 && diff >= 250;
  let raw = 14 + 30 * ratio + Math.min(14, diff / 60);
  raw = raw * attackMultiplier + bonusDamage;
  if (critical) raw *= 1.3;
  raw = Math.min(75, Math.max(5, raw));
  const full = Math.round(raw);
  if (!shielded) return { damage: full, critical, shieldReduced: 0 };
  const reduced = Math.round(full * (1 - SHIELD_REDUCTION));
  return { damage: reduced, critical, shieldReduced: full - reduced };
}

export type RoundOutcome = 'player' | 'opponent' | 'tie';

export function roundWinner(playerScore: number, opponentScore: number): RoundOutcome {
  const hi = Math.max(playerScore, opponentScore);
  if (hi === 0) return 'tie';
  if (Math.abs(playerScore - opponentScore) <= Math.max(3, hi * 0.02)) return 'tie';
  return playerScore > opponentScore ? 'player' : 'opponent';
}

/**
 * Rakip yapay zekâ: tur boyunca saniye saniye kümülatif skor eğrisi.
 * Skor patlamaları (kombolar) ve durgun anlar içerir. Deterministik.
 */
export interface OpponentTimeline {
  /** index = saniye (0..60), değer = kümülatif skor. */
  scores: number[];
  /** Kombo patlaması yaşanan saniyeler. */
  comboSeconds: number[];
  finalScore: number;
}

export function simulateOpponentRound(power: number, seed: number): OpponentTimeline {
  const rng: Rng = mulberry32(hashSeed(seed, 17, 3));
  // power: ~ 0.6 (zayıf) .. 1.6 (güçlü). Oyuncunun tipik 60 sn skoru ~ 500-900.
  const target = (480 + rng() * 380) * power;
  const comboSeconds: number[] = [];
  const weights: number[] = [];
  for (let s = 0; s < ROUND_SECONDS; s++) {
    let w = 0.5 + rng();
    if (rng() < 0.12) {
      w *= 3.2;
      comboSeconds.push(s + 1);
    }
    if (rng() < 0.1) w *= 0.1; // tıkanma
    weights.push(w);
  }
  const sum = weights.reduce((a, b) => a + b, 0);
  const scores = [0];
  let acc = 0;
  for (const w of weights) {
    acc += (w / sum) * target;
    scores.push(Math.round(acc));
  }
  return { scores, comboSeconds, finalScore: scores[scores.length - 1]! };
}

export function opponentScoreAt(tl: OpponentTimeline, elapsedSeconds: number): number {
  const i = Math.max(0, Math.min(ROUND_SECONDS, Math.floor(elapsedSeconds)));
  return tl.scores[i]!;
}

export interface MatchRewards {
  trophies: number;
  gold: number;
  boxTier: 'bronze' | 'silver' | 'legendary' | null;
}

export function matchRewards(won: boolean, rounds: number, hpLeftPct: number, rng: Rng): MatchRewards {
  if (!won) return { trophies: -12, gold: 30 + rounds * 5, boxTier: null };
  const roll = rng();
  const boxTier = hpLeftPct > 0.75 && roll < 0.35 ? 'legendary' : roll < 0.55 ? 'silver' : 'bronze';
  return { trophies: 25 + Math.round(hpLeftPct * 10), gold: 120 + rounds * 10, boxTier };
}
