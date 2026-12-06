import { createContext, useCallback, useContext, useRef, type ReactNode, type RefObject } from 'react';
import { Platform, View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TabBlurTargetContext = createContext<(target: RefObject<View | null>) => void>(() => {});

export function useTabBarHeight() {
  return 58 + Math.max(useSafeAreaInsets().bottom, 10);
}

export default function TabBlurTarget({ children }: { children: ReactNode }) {
  const target = useRef<View>(null);
  const setTarget = useContext(TabBlurTargetContext);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'android') setTarget(target);
  }, [setTarget]));
  return Platform.OS === 'android'
    ? <BlurTargetView ref={target} style={{ flex: 1 }}>{children}</BlurTargetView>
    : <View style={{ flex: 1 }}>{children}</View>;
}
