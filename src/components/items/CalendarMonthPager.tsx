import { Animated, View } from 'react-native';
import type { ReactNode } from 'react';
import { useMonthSwipe } from '@/hooks/use-month-swipe';

export type CalendarMonthPagerProps = {
  monthKey: string;
  onChangeMonth: (direction: number) => void;
  renderMonth: (offset: number) => ReactNode;
  height: number;
};

export default function CalendarMonthPager({ onChangeMonth, renderMonth }: CalendarMonthPagerProps) {
  const { translateX, swipe } = useMonthSwipe(onChangeMonth);
  return <View {...swipe.panHandlers} style={{ overflow: 'hidden' }}>
    <Animated.View style={{ transform: [{ translateX }] }}>{renderMonth(0)}</Animated.View>
  </View>;
}
