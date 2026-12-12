import { mulberry32 } from '../game/rng';
import { TOTAL_LEVELS } from '../game/levels';
import { localStore } from './local/store';
import type { LeaderboardEntry, LeaderboardKind, LeaderboardService } from './types';

const NAMES = [
  'Kaan Usta', 'Zeynep Fırtına', 'Mert Gölge', 'Elif Kraliçe', 'Baran Kurt', 'Defne Avcı', 'Arda Şampiyon',
  'Selin Yıldız', 'Emir Kral', 'Ayşe Rüzgâr', 'Yiğit Çelik', 'Ceren Işık', 'Onur Aslan', 'İpek Ay', 'Tuna Dalga',
  'Deniz Kaplan', 'Burak Zirve', 'Melis Kristal', 'Can Şimşek', 'Ece Alev', 'Kerem Bulut', 'Naz Gümüş',
  'Ali Taş', 'Sude Güneş', 'Ozan Kartal', 'Yağmur Mavi', 'Eren Kılıç', 'Pelin Zümrüt', 'Umut Demir', 'Irmak Su',
];
const COLORS = ['#E04636', '#16A36E', '#F5B731', '#3D8BD9', '#7B61C9', '#1FA3A8'];

const ranges: Record<LeaderboardKind, [number, number]> = {
  trophies: [60, 1400],
  endless: [900, 16000],
  levels: [8, 940],
};

export const leaderboardService: LeaderboardService = {
  async getBoard(kind) {
    await new Promise((r) => setTimeout(r, 200));
    const rng = mulberry32(kind.length * 7919);
    const [lo, hi] = ranges[kind];
    const me = localStore.get();
    const myScore =
      kind === 'trophies' ? me.profile.trophies : kind === 'endless' ? me.endless.allTimeBest : me.solo.unlocked - 1;
    const rows = NAMES.map((name, i) => ({
      id: `p${i}`,
      name,
      avatarColor: COLORS[i % COLORS.length]!,
      score: Math.round(lo + Math.pow(rng(), 1.6) * (hi - lo)),
      isMe: false,
    }));
    rows.push({ id: 'me', name: me.profile.name, avatarColor: me.profile.avatarColor, score: myScore, isMe: true });
    rows.sort((a, b) => b.score - a.score);
    return rows.map<LeaderboardEntry>((r, i) => ({ ...r, rank: i + 1, score: Math.min(r.score, kind === 'levels' ? TOTAL_LEVELS : r.score) }));
  },
};
