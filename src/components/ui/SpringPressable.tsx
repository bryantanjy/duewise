import { Pressable, type PressableProps } from 'react-native';
import { useState } from 'react';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function SpringPressable({ scale = 0.985, style, onPressIn, onPressOut, ...props }: PressableProps & { scale?: number }) {
  const progress = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: progress.get() }] }));
  return <AnimatedPressable {...props}
    onPressIn={event => {
      setPressed(true);
      progress.set(withSpring(scale, { damping: 23, stiffness: 420, reduceMotion: ReduceMotion.System }));
      onPressIn?.(event);
    }}
    onPressOut={event => {
      setPressed(false);
      const overshoot = 1 + (1 - scale) * 0.35;
      progress.set(withSequence(ReduceMotion.System,
        withTiming(overshoot, { duration: 105, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }),
        withSpring(1, { damping: 24, stiffness: 420, overshootClamping: true, reduceMotion: ReduceMotion.System }),
      ));
      onPressOut?.(event);
    }}
    style={[typeof style === 'function' ? style({ pressed, hovered: false }) : style, animatedStyle]} />;
}
