import { BlurView } from 'expo-blur';
import type { RefObject } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function CompactScrollTitle({ title, offset, blurTarget }: {
  title: string; offset: SharedValue<number>; blurTarget: RefObject<View | null>;
}) {
  const colors = useTheme();
  const style = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [48, 88], [0, 1], Extrapolation.CLAMP) }));
  return <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: 48, zIndex: 1,
      alignItems: 'center', justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider }, style]}>
    <BlurView intensity={55} tint={colors.background === Colors.dark.background ? 'dark' : 'light'}
      blurTarget={blurTarget} blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : 'none'}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background === Colors.dark.background ? 'rgba(24,24,29,0.85)' : 'rgba(249,249,251,0.85)' }]} />
    <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
  </Animated.View>;
}
