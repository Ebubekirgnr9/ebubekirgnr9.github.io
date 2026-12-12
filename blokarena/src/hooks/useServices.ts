import { useSyncExternalStore } from 'react';
import { auth, game, inventory } from '../services';

/**
 * Servislerden canlı veri okuyan kancalar. Gerçek bir Supabase/Firebase
 * implementasyonunda da aynı kancalar çalışır (subscribe + senkron önbellek okuma).
 */
export const useProfile = () => useSyncExternalStore(game.subscribe, game.getProfile, game.getProfile);
export const useSolo = () => useSyncExternalStore(game.subscribe, game.getSolo, game.getSolo);
export const useEndless = () => useSyncExternalStore(game.subscribe, game.getEndless, game.getEndless);
export const useSettings = () => useSyncExternalStore(game.subscribe, game.getSettings, game.getSettings);
export const useNotifications = () =>
  useSyncExternalStore(game.subscribe, game.getNotifications, game.getNotifications);
export const useInventory = () =>
  useSyncExternalStore(inventory.subscribe, inventory.getInventory, inventory.getInventory);
export const useAuthUser = () => useSyncExternalStore(auth.subscribe, auth.getUser, auth.getUser);
