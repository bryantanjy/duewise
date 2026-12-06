import { useRef } from 'react';
import { View, useWindowDimensions, type ViewProps } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

const settle = { damping: 26, stiffness: 300, overshootClamping: true, reduceMotion: ReduceMotion.System } as const;

export default function DraggablePanel({ children, style, onDismiss, onLayout, ...props }: ViewProps & { onDismiss: () => void }) {
  const colors = useTheme();
  const reducedMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(reducedMotion ? 0 : height);
  const measured = useRef(false);
  const startOffset = useSharedValue(0);
  const startY = useSharedValue(0);
  const closing = useSharedValue(false);
  const motionStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  const drag = Gesture.Pan()
    .activeOffsetY(6)
    .failOffsetX([-24, 24])
    .onStart(({ absoluteY, translationY }) => {
      if (closing.get()) return;
      cancelAnimation(offset);
      startOffset.set(offset.get());
      startY.set(absoluteY - translationY);
    })
    .onUpdate(({ absoluteY }) => {
      if (closing.get() || reducedMotion) return;
      const distance = startOffset.get() + absoluteY - startY.get();
      offset.set(Math.max(0, Math.min(height, distance)));
    })
    .onEnd(({ absoluteY, velocityY }) => {
      if (closing.get()) return;
      const distance = absoluteY - startY.get();
      if (distance <= 80 && (distance <= 20 || velocityY <= 800)) return;
      closing.set(true);
      if (reducedMotion) {
        scheduleOnRN(onDismiss);
      } else {
        offset.set(withTiming(height, { duration: 230, easing: Easing.in(Easing.cubic), reduceMotion: ReduceMotion.System }, finished => {
          if (finished) scheduleOnRN(onDismiss);
        }));
      }
    })
    .onFinalize(() => {
      if (!closing.get() && !reducedMotion) {
        offset.set(withSpring(0, settle));
      }
    });

  return <Animated.View {...props} style={[style, motionStyle]} onLayout={event => {
    if (!measured.current) {
      measured.current = true;
      if (reducedMotion) offset.set(0);
      else {
        offset.set(event.nativeEvent.layout.height);
        offset.set(withSpring(0, settle));
      }
    }
    onLayout?.(event);
  }}>
    <GestureHandlerRootView style={{ height: 44 }}>
      <GestureDetector gesture={drag}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ height: 5, width: 40, borderRadius: 3, backgroundColor: colors.textSecondary, opacity: 0.55 }} />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
    {children}
  </Animated.View>;
}
