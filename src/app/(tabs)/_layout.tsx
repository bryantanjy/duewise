import { useState, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View, type ColorValue } from 'react-native';
import { BlurView } from 'expo-blur';
import { TabBlurTargetContext, useTabBarHeight } from '@/components/ui/TabBlurTarget';
import { Colors } from '@/constants/theme';
import { Tabs } from 'expo-router';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import House from 'lucide-react-native/icons/house';
import ListChecks from 'lucide-react-native/icons/list-checks';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '@/hooks/use-theme';
import { tickSelection } from '@/utils/haptics';

const filledIcons = {
  home: 'M12 2.7 2.7 10v10a1 1 0 0 0 1 1H9v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6h5.3a1 1 0 0 0 1-1V10L12 2.7Z',
  items: 'M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm.5 6.2 2.2 2.2 3.7-3.7-1.1-1.1-2.6 2.6-1.1-1.1-1.1 1.1ZM12 8v1.5h5.5V8H12Zm-6.5 8.2 2.2 2.2 3.7-3.7-1.1-1.1-2.6 2.6-1.1-1.1-1.1 1.1ZM12 16v1.5h5.5V16H12Z',
  calendar: 'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V2ZM5 9v2h14V9H5Zm2 5v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2Zm-8 4v2h2v-2H7Zm4 0v2h2v-2h-2Z',
} as const;

function FilledTabIcon({ name, color }: { name: keyof typeof filledIcons; color: ColorValue }) {
  return <Svg width={21} height={21} viewBox="0 0 24 24" accessible={false}>
    <Path d={filledIcons[name]} fill={color} fillRule="evenodd" />
  </Svg>;
}

function TabIconMotion({ bounce, children }: { bounce: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const lift = bounce.get();
    return { transform: [{ translateY: -7 * lift }, { scale: 1 + 0.09 * lift }] };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

function bounceTab(bounce: SharedValue<number>) {
  bounce.set(withSequence(
    ReduceMotion.System,
    withTiming(-0.25, { duration: 45, reduceMotion: ReduceMotion.System }),
    withTiming(1, { duration: 105, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }),
    withSpring(0, { stiffness: 290, damping: 13, mass: 0.65, reduceMotion: ReduceMotion.System }),
  ));
}

export default function TabLayout() {
  const colors = useTheme();
  const height = useTabBarHeight();
  const homeBounce = useSharedValue(0);
  const itemsBounce = useSharedValue(0);
  const calendarBounce = useSharedValue(0);
  const [blurTarget, setBlurTarget] = useState<RefObject<View | null>>();
  const dark = colors.background === Colors.dark.background;

  return (
    <TabBlurTargetContext.Provider value={setBlurTarget}><Tabs
      screenListeners={({ navigation }) => ({
        tabPress: () => { if (!navigation.isFocused()) tickSelection(); },
      })}
      screenOptions={{
        headerShown: false,
        animation: 'none',
        sceneStyle: { backgroundColor: colors.homeBackground },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarBackground: () => <BlurView blurTarget={blurTarget}
          blurMethod={Platform.OS === 'android' && blurTarget ? 'dimezisBlurViewSdk31Plus' : 'none'}
          intensity={38} tint={dark ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, {
            backgroundColor: dark ? 'rgba(24,24,29,0.85)' : 'rgba(249,249,251,0.85)',
          }]} />,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.2,
          marginTop: -3,
        },
        tabBarItemStyle: {
          borderRadius: 16,
          marginHorizontal: 4,
          marginVertical: 0,
        },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopColor: colors.navigationBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          height,
          paddingHorizontal: 8,
          paddingBottom: height - 58,
          paddingTop: 8,
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: -8 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          elevation: 12,
        },
      }}>
      <Tabs.Screen
        name="index"
        listeners={{ focus: () => bounceTab(homeBounce) }}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIconMotion bounce={homeBounce}>{focused ? <FilledTabIcon name="home" color={color} /> : <House color={color} size={21} />}</TabIconMotion>
          ),
        }}
      />
      <Tabs.Screen
        name="items"
        listeners={{ focus: () => bounceTab(itemsBounce) }}
        options={{
          title: 'Items',
          tabBarIcon: ({ color, focused }) => (
            <TabIconMotion bounce={itemsBounce}>{focused ? <FilledTabIcon name="items" color={color} /> : <ListChecks color={color} size={21} />}</TabIconMotion>
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        listeners={{ focus: () => bounceTab(calendarBounce) }}
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, focused }) => (
            <TabIconMotion bounce={calendarBounce}>{focused ? <FilledTabIcon name="calendar" color={color} /> : <CalendarDays color={color} size={21} />}</TabIconMotion>
          ),
        }}
      />
    </Tabs></TabBlurTargetContext.Provider>
  );
}
