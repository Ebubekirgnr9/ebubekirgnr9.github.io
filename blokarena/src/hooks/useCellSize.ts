import { useWindowDimensions } from 'react-native';
import { BOARD_PAD } from '../components/game/Board';

/** Ekran genişliği/yüksekliğine göre hücre boyutu (px). `reserved`: tahta dışındaki dikey alan. */
export function useCellSize(reserved: number): number {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, 480) - 32 - BOARD_PAD * 2;
  const h = height - reserved - BOARD_PAD * 2;
  return Math.max(30, Math.min(46, Math.floor(Math.min(w, h) / 8)));
}
