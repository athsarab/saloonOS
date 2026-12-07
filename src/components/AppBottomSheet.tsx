import { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { elevation, iconSize, radius, spacing, type } from '../theme/tokens';

type AppBottomSheetProps = PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Prevents dismissal while a request is in flight. */
  locked?: boolean;
}>;

export function AppBottomSheet({ visible, title, onClose, children, locked = false }: AppBottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => { if (!locked) onClose(); };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <BlurView intensity={24} tint={colors.blurTint} style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close panel" accessibilityRole="button" onPress={close} />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            elevation.overlay,
            {
              backgroundColor: colors.surfaceRaised,
              borderColor: colors.glassBorder,
              borderTopColor: colors.glassHighlight,
              marginTop: insets.top + spacing.xxl,
              shadowColor: colors.text,
            },
          ]}
        >
          <BlurView
            intensity={64}
            tint={colors.blurTint}
            experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[type.heading, styles.title, { color: colors.text }]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close panel"
              accessibilityState={{ disabled: locked }}
              disabled={locked}
              onPress={onClose}
              style={[styles.close, { backgroundColor: colors.surfaceMuted }, locked && styles.disabled]}
            >
              <X size={iconSize.md} color={colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.lg }]}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, borderWidth: 1, borderBottomWidth: 0, flexShrink: 1, overflow: 'hidden', paddingHorizontal: spacing.xl },
  handle: { alignSelf: 'center', borderRadius: 3, height: 4, marginTop: spacing.sm + 2, width: 38 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  title: { flex: 1 },
  close: { alignItems: 'center', borderRadius: 18, height: 34, justifyContent: 'center', width: 34 },
  disabled: { opacity: 0.4 },
  content: { gap: spacing.lg, paddingTop: spacing.md },
});
