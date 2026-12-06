import { useEffect, type ReactNode } from 'react';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Animated, { Easing, FadeIn, FadeOut, LinearTransition, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const resize = LinearTransition.duration(240).easing(Easing.inOut(Easing.cubic)).reduceMotion(ReduceMotion.System);
const reveal = FadeIn.duration(190).reduceMotion(ReduceMotion.System);
const conceal = FadeOut.duration(130).reduceMotion(ReduceMotion.System);

export function DisclosureChevron({ expanded, color, size = 17 }: { expanded: boolean; color: string; size?: number }) {
  const rotation = useSharedValue(expanded ? 180 : 0);
  useEffect(() => {
    rotation.set(withTiming(expanded ? 180 : 0, { duration: 240, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.System }));
  }, [expanded, rotation]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));
  return <Animated.View style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <ChevronDown size={size} color={color} />
  </Animated.View>;
}

export function DisclosureBody({ expanded, children }: { expanded: boolean; children: ReactNode }) {
  return <Animated.View layout={resize} style={{ overflow: 'hidden' }} pointerEvents={expanded ? 'auto' : 'none'}
    accessibilityElementsHidden={!expanded} importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}>
    {expanded ? <Animated.View entering={reveal} exiting={conceal}>{children}</Animated.View> : null}
  </Animated.View>;
}
