import { ComponentProps, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Home, LucideIcon, MoreHorizontal, ShoppingBag, Users } from 'lucide-react-native';
import { triggerHaptic } from '../lib/haptics';
import { usePermissions } from '../lib/permissions';
import { useTheme } from '../theme/ThemeProvider';
import { control, elevation, iconSize, radius, spacing, type } from '../theme/tokens';
import { AppOfflineBanner } from './AppOfflineBanner';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

type Destination = { name: string; label: string; icon: LucideIcon; permission?: 'checkout' };

export const destinations: Destination[] = [
  { name: 'index', label: 'Home', icon: Home },
  { name: 'appointments', label: 'Appointments', icon: CalendarDays },
  { name: 'checkout', label: 'POS', icon: ShoppingBag, permission: 'checkout' },
  { name: 'customers', label: 'Customers', icon: Users },
  { name: 'more', label: 'More', icon: MoreHorizontal },
];

// Sub-screens highlight the destination they belong to.
const parentOf: Record<string, string> = {
  sales: 'more', settings: 'more', sync: 'more', 'account-security': 'more', 'offline-checkout': 'checkout',
};

function TabItem({
  label,
  icon: Icon,
  selected,
  onPress,
  onLongPress,
}: {
  label: string;
  icon: LucideIcon;
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(selected ? 1 : 0.96);

  useEffect(() => {
    scale.value = withSpring(selected ? 1 : 0.95, { damping: 16, stiffness: 320 });
  }, [scale, selected]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const color = selected ? colors.primary : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Animated.View
        style={[
          styles.indicator,
          animStyle,
          selected && {
            backgroundColor: colors.navigationActive,
            borderColor: colors.glassBorder,
            borderWidth: StyleSheet.hairlineWidth,
          },
        ]}
      >
        <Icon color={color} size={iconSize.lg - 3} strokeWidth={selected ? 2.3 : 1.9} />
        {selected ? <Text numberOfLines={1} style={[type.micro, { color }]}>{label}</Text> : null}
      </Animated.View>
    </Pressable>
  );
}

export function AppTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { can } = usePermissions();
  const focusedName = state.routes[state.index]?.name ?? 'index';
  const active = parentOf[focusedName] ?? focusedName;
  const visible = destinations.filter((item) => !item.permission || can(item.permission));

  return (
    <View style={styles.container} pointerEvents="box-none">
      <AppOfflineBanner />
      <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]} pointerEvents="box-none">
        <View
          style={[
            styles.pill,
            elevation.overlay,
            {
              borderColor: colors.glassBorder,
              borderTopColor: colors.glassHighlight,
            },
          ]}
        >
          <BlurView
            intensity={56}
            tint={colors.blurTint}
            experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.pillTint, { backgroundColor: colors.navigation }]}>
            {visible.map((item) => {
              const route = state.routes.find((value) => value.name === item.name);
              if (!route) return null;
              const selected = active === item.name;
              const onPress = () => {
                triggerHaptic('selection');
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (focusedName !== item.name && !event.defaultPrevented) navigateToTab(route.key);
              };
              return (
                <TabItem
                  key={item.name}
                  label={item.label}
                  icon={item.icon}
                  selected={selected}
                  onPress={onPress}
                  onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                />
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: 'transparent' },
  bar: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  pill: { borderRadius: radius.pill, borderWidth: 1, overflow: 'hidden' },
  pillTint: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-around', minHeight: control.tab + 2, paddingHorizontal: spacing.xs + 2 },
  item: { alignItems: 'center', flex: 1, justifyContent: 'center', minHeight: control.tab },
  indicator: { alignItems: 'center', borderRadius: radius.pill, flexDirection: 'row', gap: spacing.xs + 2, justifyContent: 'center', minHeight: 38, minWidth: 44, paddingHorizontal: spacing.md },
});
