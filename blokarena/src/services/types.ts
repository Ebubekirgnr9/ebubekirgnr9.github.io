/**
 * VERİTABANI SÖZLEŞMESİ
 * ---------------------
 * Ekranlar yalnızca bu arayüzlere ve `services/index.ts` export'larına konuşur.
 * Supabase / Firebase Realtime bağlarken yalnızca bu arayüzlerin implementasyonunu
 * (src/services/*.ts) değiştirmeniz yeterlidir.
 *
 * Kural: `get*` okumaları SENKRON ve önbellekten döner (UI render'ı için),
 * mutasyonlar Promise döner (ağ gecikmesine hazır), `subscribe` ise canlı
 * değişiklikleri (Realtime kanalı / onSnapshot) bildirir.
 */
import type { BoxTier, EquippedMap, PowerupId, SkillId, Slot } from '../data/catalog';

export type Unsubscribe = () => void;

export interface Subscribable {
  subscribe(listener: () => void): Unsubscribe;
}

export interface PlayerProfile {
  id: string;
  name: string;
  /** Avatar rengi (hex). */
  avatarColor: string;
  xp: number;
  gold: number;
  gems: number;
  trophies: number;
  streak: number;
  /** YYYY-MM-DD */
  lastLoginDate: string;
}

export interface SoloProgress {
  /** seviye → en iyi yıldız (1-3) */
  stars: Record<number, number>;
  bestScores: Record<number, number>;
  /** Oynanabilir en yüksek seviye. */
  unlocked: number;
}

export interface EndlessRecords {
  allTimeBest: number;
  dailyBest: number;
  /** dailyBest'in ait olduğu gün (YYYY-MM-DD). */
  dailyDate: string;
}

export interface Settings {
  theme: 'light' | 'dark';
  haptics: boolean;
}

export interface Inventory {
  ownedItems: string[];
  equipped: EquippedMap;
  /** Yetenek seviyesi (0/yok = kilitli). */
  skillLevels: Partial<Record<SkillId, number>>;
  skillCards: Partial<Record<SkillId, number>>;
  equippedSkills: SkillId[];
  boxes: Record<BoxTier, number>;
  powerups: Record<PowerupId, number>;
  /** Seçili görselli karakter (yoksa 'mascot'). */
  character?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export interface SaveData {
  version: number;
  profile: PlayerProfile;
  solo: SoloProgress;
  endless: EndlessRecords;
  settings: Settings;
  inventory: Inventory;
  notifications: NotificationItem[];
}

export interface LevelResult {
  newBest: boolean;
  starsBefore: number;
  starsAfter: number;
  goldEarned: number;
  unlockedNext: boolean;
}

export interface EndlessResult {
  newDailyBest: boolean;
  newAllTimeBest: boolean;
}

export interface GameService extends Subscribable {
  getProfile(): PlayerProfile;
  getSolo(): SoloProgress;
  getEndless(): EndlessRecords;
  getSettings(): Settings;
  getNotifications(): NotificationItem[];
  updateSettings(patch: Partial<Settings>): Promise<void>;
  setPlayerName(name: string): Promise<void>;
  addCurrency(delta: { gold?: number; gems?: number }): Promise<boolean>;
  completeLevel(level: number, stars: number, score: number): Promise<LevelResult>;
  submitEndlessScore(score: number): Promise<EndlessResult>;
  usePowerup(id: PowerupId): Promise<boolean>;
  buyPowerup(id: PowerupId): Promise<boolean>;
  markNotificationsRead(): Promise<void>;
  /** Günlük seri güncellemesi (uygulama açılışında). */
  touchDailyStreak(): Promise<void>;
  resetAll(): Promise<void>;
}

export type BoxReward =
  | { kind: 'gold'; amount: number }
  | { kind: 'item'; itemId: string; duplicate: boolean; compensation: number }
  | { kind: 'skillCard'; skillId: SkillId; count: number; unlocked: boolean };

export interface InventoryService extends Subscribable {
  getInventory(): Inventory;
  buyItem(itemId: string): Promise<{ ok: boolean; reason?: string }>;
  equip(itemId: string): Promise<boolean>;
  unequip(slot: Slot): Promise<void>;
  setCharacter(id: string): Promise<void>;
  unlockSkill(id: SkillId): Promise<{ ok: boolean; reason?: string }>;
  upgradeSkill(id: SkillId): Promise<{ ok: boolean; reason?: string }>;
  setEquippedSkills(ids: SkillId[]): Promise<boolean>;
  buyBox(tier: BoxTier): Promise<{ ok: boolean; reason?: string }>;
  grantBox(tier: BoxTier): Promise<void>;
  /** Kutuyu açar, ödülleri envantere ekler ve döndürür. */
  openBox(tier: BoxTier): Promise<BoxReward[] | null>;
}

export interface OpponentLoadout {
  equipped: EquippedMap;
  skills: SkillId[];
  skillLevels: Partial<Record<SkillId, number>>;
}

export interface Opponent {
  id: string;
  name: string;
  level: number;
  trophies: number;
  loadout: OpponentLoadout;
  maxHp: number;
  attackMult: number;
  scoreMult: number;
  /** Yapay zekâ skor gücü (≈0.6–1.6). */
  aiPower: number;
}

export interface Friend {
  id: string;
  name: string;
  online: boolean;
  level: number;
  trophies: number;
  lastSeen: string;
}

export interface Room {
  code: string;
  hostName: string;
}

export interface MatchSummary {
  won: boolean;
  rounds: number;
  hpLeftPct: number;
}

export interface MatchSettlement {
  trophiesDelta: number;
  gold: number;
  xp: number;
  boxTier: BoxTier | null;
}

export interface MatchmakingService {
  getFriends(): Promise<Friend[]>;
  findQuickMatch(): Promise<Opponent>;
  createRoom(): Promise<Room>;
  /** Odaya bir rakip girene kadar bekler (gerçek sürümde Realtime kanalı). */
  waitForGuest(code: string, signal?: AbortSignal): Promise<Opponent>;
  joinRoom(code: string): Promise<{ ok: true; opponent: Opponent } | { ok: false; reason: string }>;
  invite(friendId: string): Promise<{ ok: true; opponent: Opponent } | { ok: false; reason: string }>;
  /** Maç sonucunu işler: kupa, altın, kutu ödülünü profile yazar. */
  reportResult(summary: MatchSummary): Promise<MatchSettlement>;
}

export type LeaderboardKind = 'trophies' | 'endless' | 'levels';

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  score: number;
  isMe: boolean;
  avatarColor: string;
}

export interface LeaderboardService {
  getBoard(kind: LeaderboardKind): Promise<LeaderboardEntry[]>;
}

// ---------------------------------------------------------------- Kimlik doğrulama

export type AuthProvider = 'google' | 'apple' | 'email';

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  provider: AuthProvider;
}

/**
 * Giriş / kayıt. Gerçek sürümde: Supabase `signInWithIdToken` / `signInWithOAuth` veya
 * Firebase `signInWithCredential` (Google: expo-auth-session, Apple: expo-apple-authentication).
 */
export interface AuthService extends Subscribable {
  getUser(): AuthUser | null;
  signInWithProvider(provider: 'google' | 'apple'): Promise<AuthUser>;
  signInWithEmail(email: string, password: string): Promise<{ ok: true; user: AuthUser } | { ok: false; reason: string }>;
  register(name: string, email: string, password: string): Promise<{ ok: true; user: AuthUser } | { ok: false; reason: string }>;
  signOut(): Promise<void>;
}
