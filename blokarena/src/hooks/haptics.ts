import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { game } from '../services';

export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'select';

/** Ayarlardan kapatılabilir, web'de sessizce atlanır. */
export function haptic(kind: HapticKind = 'light'): void {
  if (Platform.OS === 'web' || !game.getSettings().haptics) return;
  try {
    switch (kind) {
      case 'light': void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); break;
      case 'medium': void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); break;
      case 'heavy': void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); break;
      case 'success': void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); break;
      case 'error': void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); break;
      case 'select': void Haptics.selectionAsync(); break;
    }
  } catch {
    // Cihaz desteklemiyor.
  }
}
