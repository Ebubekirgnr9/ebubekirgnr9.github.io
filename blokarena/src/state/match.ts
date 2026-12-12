import type { Opponent } from '../services';

/** Lobiden savaş ekranına geçerken seçilen rakibi taşır (rota parametresi yerine). */
let current: Opponent | null = null;
export const setCurrentOpponent = (o: Opponent | null) => {
  current = o;
};
export const getCurrentOpponent = () => current;
