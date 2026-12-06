import { useEffect } from 'react';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const strokeLength = 27;
const ringLength = 62.84;
const innerCheckLength = 15;
const relayPoint = 0.58;

export function CompletionCheckmark({ color, size = 22 }: { color: string; size?: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 420, easing: Easing.linear, reduceMotion: ReduceMotion.System }));
  }, [progress]);
  const ring = useAnimatedProps(() => ({
    strokeDashoffset: ringLength * (1 - Math.min(1, progress.get() / relayPoint)),
    opacity: progress.get() > 0 ? 1 : 0,
  }));
  const check = useAnimatedProps(() => {
    const stage = Math.max(0, (progress.get() - relayPoint) / (1 - relayPoint));
    return { strokeDashoffset: innerCheckLength * (1 - stage), opacity: stage > 0 ? 1 : 0 };
  });
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    <AnimatedPath d="M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20" fill="none" stroke={color} strokeWidth={1.8}
      strokeLinecap="round" strokeDasharray={[ringLength, ringLength]} animatedProps={ring} />
    <AnimatedPath d="M7 12l3 3 7-7" fill="none" stroke={color} strokeWidth={2.1}
      strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[innerCheckLength, innerCheckLength]} animatedProps={check} />
  </Svg>;
}

export default function AnimatedCheckmark({ checked, color, size = 15 }: { checked: boolean; color: string; size?: number }) {
  const progress = useSharedValue(checked ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(checked ? 1 : 0, {
      duration: checked ? 210 : 130,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    }));
  }, [checked, progress]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: strokeLength * (1 - progress.get()),
    opacity: progress.get() === 0 ? 0 : 1,
  }));
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
    <AnimatedPath d="M4 12l5 5L20 6" fill="none" stroke={color} strokeWidth={3}
      strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[strokeLength, strokeLength]} animatedProps={animatedProps} />
  </Svg>;
}
