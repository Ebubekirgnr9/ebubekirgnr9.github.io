import { useWindowDimensions } from 'react-native';
import { BOARD_PAD } from '../components/game/Board';

/**
 * Yatay yerleşim: tahta yüksekliğe göre boyutlanır.
 * `reserved`: tahta dışındaki dikey alan, `side`: tahtanın yanındaki yatay alan (tepsi + yan panel).
 */
export function useCellSize(reserved: number, side = 0): number {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, 1100) - side - BOARD_PAD * 2;
  const h = height - reserved - BOARD_PAD * 2;
  return Math.max(24, Math.min(46, Math.floor(Math.min(w, h) / 8)));
}
