import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useMonthSwipe } from '@/hooks/use-month-swipe';
import type { CalendarMonthPagerProps } from './CalendarMonthPager';

const monthsPerWindow = 120;
const pages = Array.from({ length: monthsPerWindow }, (_, index) => index);

function MonthPages({ onChangeMonth, renderMonth, height, page }: CalendarMonthPagerProps & { page: number }) {
  const reducedMotion = useReducedMotion();
  const { swipe } = useMonthSwipe(onChangeMonth);
  const pager = useRef<PagerView>(null);
  const nativePage = useRef(page);
  useEffect(() => {
    if (nativePage.current === page) return;
    nativePage.current = page;
    pager.current?.setPageWithoutAnimation(page);
  }, [page]);

  if (reducedMotion) return <View {...swipe.panHandlers}>{renderMonth(0)}</View>;

  return <PagerView ref={pager} initialPage={page} offscreenPageLimit={1} style={{ height }}
    onPageSelected={({ nativeEvent }) => {
      const next = nativeEvent.position;
      if (next === nativePage.current) return;
      nativePage.current = next;
      onChangeMonth(next - page);
    }}>
    {pages.map(index => <View key={index} collapsable={false}
      accessibilityElementsHidden={index !== page} importantForAccessibility={index === page ? 'auto' : 'no-hide-descendants'}>
      {Math.abs(index - page) <= 2 ? renderMonth(index - page) : null}
    </View>)}
  </PagerView>;
}

export default function CalendarMonthPager(props: CalendarMonthPagerProps) {
  const [year, month] = props.monthKey.split('-').map(Number);
  const monthIndex = year * 12 + month - 1;
  const [firstMonth, setFirstMonth] = useState(() => monthIndex - Math.floor(monthsPerWindow / 2));
  const page = monthIndex - firstMonth;
  if (page <= 0 || page >= monthsPerWindow - 1) {
    setFirstMonth(monthIndex - Math.floor(monthsPerWindow / 2));
    return null;
  }
  return <MonthPages key={firstMonth} {...props} page={page} />;
}
