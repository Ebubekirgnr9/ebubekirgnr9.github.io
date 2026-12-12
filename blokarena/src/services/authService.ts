import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthService, AuthUser } from './types';

const KEY = 'blokarena.auth.v1';

interface Stored {
  user: AuthUser | null;
  /** YALNIZCA SAHTE ARKA UÇ: e-posta hesapları. Gerçek sürümde sunucu tarafında tutulur. */
  accounts: Record<string, { name: string; password: string }>;
}

let state: Stored = { user: null, accounts: {} };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const persist = () => AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => undefined);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export async function initAuth(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw) as Stored;
  } catch {
    /* bozuk kayıt: çıkış yapılmış say */
  }
}

function setUser(user: AuthUser | null) {
  state = { ...state, user };
  void persist();
  emit();
}

export const authService: AuthService = {
  subscribe(l) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getUser: () => state.user,

  async signInWithProvider(provider) {
    // Sahte sağlayıcı akışı: gerçek OAuth penceresi yerine kısa bir gecikme.
    await sleep(900);
    const user: AuthUser = {
      id: `${provider}_demo`,
      name: provider === 'google' ? 'Google Oyuncusu' : 'Apple Oyuncusu',
      email: provider === 'google' ? 'oyuncu@gmail.com' : null,
      provider,
    };
    setUser(user);
    return user;
  },

  async signInWithEmail(email, password) {
    await sleep(500);
    const acc = state.accounts[email.trim().toLowerCase()];
    if (!acc || acc.password !== password) return { ok: false, reason: 'E-posta veya şifre hatalı.' };
    const user: AuthUser = { id: `email_${email}`, name: acc.name, email: email.trim().toLowerCase(), provider: 'email' };
    setUser(user);
    return { ok: true, user };
  },

  async register(name, email, password) {
    await sleep(600);
    const mail = email.trim().toLowerCase();
    if (name.trim().length < 2) return { ok: false, reason: 'Adın en az 2 karakter olmalı.' };
    if (!validEmail(mail)) return { ok: false, reason: 'Geçerli bir e-posta gir.' };
    if (password.length < 6) return { ok: false, reason: 'Şifre en az 6 karakter olmalı.' };
    if (state.accounts[mail]) return { ok: false, reason: 'Bu e-posta ile zaten bir hesap var.' };
    state = { ...state, accounts: { ...state.accounts, [mail]: { name: name.trim(), password } } };
    const user: AuthUser = { id: `email_${mail}`, name: name.trim(), email: mail, provider: 'email' };
    setUser(user);
    return { ok: true, user };
  },

  async signOut() {
    setUser(null);
  },
};
