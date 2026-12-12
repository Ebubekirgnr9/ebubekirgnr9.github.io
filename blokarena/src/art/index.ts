import type { ImageSourcePropType } from 'react-native';
import { ART } from './registry';

/** assets/art içindeki görsel varsa kaynağını döndürür; yoksa null (ekran vektör yedeğini çizer). */
export function art(name: string): ImageSourcePropType | null {
  const v = ART[name];
  return v === undefined ? null : (v as ImageSourcePropType);
}
