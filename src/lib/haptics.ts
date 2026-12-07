import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function triggerHaptic(kind: 'light' | 'medium' | 'selection' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'selection') void Haptics.selectionAsync();
    else if (kind === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'medium') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics are optional enhancement; ignore unsupported hardware errors.
  }
}
