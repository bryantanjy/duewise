import { useMemo, useState } from 'react';
import { Animated, PanResponder, View, useWindowDimensions, type ViewProps } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

export default function DraggablePanel({ children, style, onDismiss, ...props }: ViewProps & { onDismiss: () => void }) {
  const colors = useTheme();
  const reducedMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const [offset] = useState(() => new Animated.Value(0));
  const gesture = useMemo(() => {
    const restore = () => Animated.spring(offset, {
      toValue: 0, speed: 22, bounciness: 0, useNativeDriver: true,
    }).start();
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => offset.stopAnimation(),
      onPanResponderMove: (_, { dy }) => offset.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy > 80 || (dy > 20 && vy > 0.8)) {
          Animated.timing(offset, { toValue: height, duration: reducedMotion ? 0 : 180, useNativeDriver: true })
            .start(({ finished }) => { if (finished) onDismiss(); });
        } else if (reducedMotion) offset.setValue(0);
        else restore();
      },
      onPanResponderTerminate: restore,
    });
  }, [height, offset, onDismiss, reducedMotion]);
  return <Animated.View {...props} style={[style, { transform: [{ translateY: offset }] }]}>
    <View {...gesture.panHandlers} style={{ height: 44, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ height: 5, width: 40, borderRadius: 3, backgroundColor: colors.textSecondary, opacity: 0.55 }} />
    </View>
    {children}
  </Animated.View>;
}
