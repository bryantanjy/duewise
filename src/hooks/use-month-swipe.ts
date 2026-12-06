import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export function useMonthSwipe(changeMonth: (offset: number) => void) {
  const reducedMotion = useReducedMotion();
  const [translateX] = useState(() => new Animated.Value(0));
  useEffect(() => () => translateX.stopAnimation(), [translateX]);

  return useMemo(() => {
    const settle = () => Animated.timing(translateX, {
      toValue: 0, duration: 210, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start();
    const navigate = (direction: number) => {
      translateX.stopAnimation();
      translateX.setValue(reducedMotion ? 0 : direction * 58);
      changeMonth(direction);
      if (!reducedMotion) settle();
    };
    const swipe = PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => Math.abs(dx) > 12 && Math.abs(dx) > 2 * Math.abs(dy),
      onPanResponderGrant: () => translateX.stopAnimation(),
      onPanResponderMove: (_, { dx }) => {
        if (!reducedMotion) translateX.setValue(Math.max(-64, Math.min(64, dx * 0.48)));
      },
      onPanResponderRelease: (_, { dx }) => {
        if (Math.abs(dx) >= 40) navigate(dx < 0 ? 1 : -1);
        else if (!reducedMotion) settle();
      },
      onPanResponderTerminate: () => { if (!reducedMotion) settle(); },
    });
    return { translateX, navigate, swipe };
  }, [changeMonth, reducedMotion, translateX]);
}
