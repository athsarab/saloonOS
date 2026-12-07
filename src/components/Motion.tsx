import { PropsWithChildren } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { triggerHaptic } from '../lib/haptics';

const SPRING_CONFIG = { damping: 18, stiffness: 380, mass: 0.6 };

type AnimatedPressableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: 'light' | 'medium' | 'selection' | false;
};

export function AnimatedPressable({
  children,
  style,
  scaleTo = 0.975,
  haptic = 'light',
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  ...props
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        disabled={disabled}
        onPressIn={(event) => {
          if (!disabled) scale.set(withSpring(scaleTo, SPRING_CONFIG));
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.set(withSpring(1, SPRING_CONFIG));
          onPressOut?.(event);
        }}
        onPress={(event) => {
          if (!disabled && haptic) triggerHaptic(haptic);
          onPress?.(event);
        }}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function FadeInSection({ children, delay = 0, style }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  return (
    <Animated.View entering={FadeInDown.duration(240).delay(delay)} style={style}>
      {children}
    </Animated.View>
  );
}
