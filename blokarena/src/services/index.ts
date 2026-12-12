/**
 * SERVİS GİRİŞ NOKTASI
 * Ekranlar yalnızca buradan import eder. Supabase / Firebase'e geçerken
 * aşağıdaki beş export'u kendi implementasyonlarınızla değiştirin
 * (arayüzler: ./types.ts). Başka hiçbir ekran dosyasına dokunmanız gerekmez.
 */
import { localStore } from './local/store';
import { gameService } from './gameService';
import { inventoryService } from './inventoryService';
import { leaderboardService } from './leaderboardService';
import { matchmakingService } from './matchmakingService';
import { authService, initAuth } from './authService';
import type { AuthService, GameService, InventoryService, LeaderboardService, MatchmakingService } from './types';

export const game: GameService = gameService;
export const inventory: InventoryService = inventoryService;
export const matchmaking: MatchmakingService = matchmakingService;
export const leaderboard: LeaderboardService = leaderboardService;
export const auth: AuthService = authService;

/** Uygulama açılışında bir kez çağrılır (kayıtlı veriyi yükler, günlük seriyi günceller). */
export async function initServices(): Promise<void> {
  await Promise.all([localStore.init(), initAuth()]);
  await game.touchDailyStreak();
}

export * from './types';
