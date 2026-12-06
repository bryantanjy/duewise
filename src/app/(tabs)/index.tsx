import { BlurTargetView } from 'expo-blur';
import TabBlurTarget, { useTabBarHeight } from '@/components/ui/TabBlurTarget';
import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useFocusEffect } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Plus from 'lucide-react-native/icons/plus';
import Settings from 'lucide-react-native/icons/settings';
import { useCallback, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SubscriptionSummary from '@/components/items/SubscriptionSummary';
import Animated, { LinearTransition, ReduceMotion, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import CompactScrollTitle from '@/components/ui/CompactScrollTitle';
import SpringPressable from '@/components/ui/SpringPressable';

import HomeReminderRow from '@/components/items/HomeReminderRow';
import type { ItemRowData } from '@/components/items/ItemRow';
import { db } from '@/db';
import { categories, items } from '@/db/schema';
import { parseLocalDate, toDateInput } from '@/utils/dates';
import { useTheme } from '@/hooks/use-theme';
import { useEasedNumber } from '@/hooks/use-eased-number';

const reflow = LinearTransition.springify().damping(24).reduceMotion(ReduceMotion.System);

const dashboardItemsQuery = db.select({
  categoryColor: categories.color, categoryName: categories.name, id: items.id,
  importance: items.importance, name: items.name, repeatType: items.repeatType,
  repeatInterval: items.repeatInterval, targetDate: items.targetDate,
}).from(items).leftJoin(categories, eq(items.categoryId, categories.id))
  .where(eq(items.archived, false)).orderBy(items.targetDate);

function openItem(item: ItemRowData) {
  router.push({ pathname: '/item/[id]', params: { id: String(item.id) } });
}

export default function HomeScreen() {
  const colors = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { data, error, updatedAt } = useLiveQuery(dashboardItemsQuery);
  const [today, setToday] = useState(() => toDateInput(new Date()));
  useFocusEffect(useCallback(() => {
    const refresh = () => setToday(toDateInput(new Date()));
    refresh();
    const timer = setInterval(refresh, 60000);
    const listener = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, []));
  const groups = [
    { title: 'Overdue', rows: data.filter(item => item.targetDate < today) },
    { title: 'Upcoming', rows: data.filter(item => item.targetDate >= today) },
  ];
  const todayFormatted = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(parseLocalDate(today));
  const overdue = groups[0].rows.length;
  const visibleOverdue = useEasedNumber(overdue);
  const blurTarget = useRef<View>(null);
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => { offset.set(event.contentOffset.y); });
  const addItem = () => router.push('/item/new');

  return <TabBlurTarget><SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.homeBackground }}>
    <View style={{ flex: 1 }}><BlurTargetView ref={blurTarget} style={{ flex: 1 }}><Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16, paddingBottom: 28 + tabBarHeight }}>
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, lineHeight: 18, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textSecondary }}>{todayFormatted}</Text>
            <Text accessibilityRole="header" style={{ fontSize: 34, lineHeight: 42, fontWeight: '600', letterSpacing: -0.5, color: colors.text }}>Reminders</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <SpringPressable scale={0.96} accessibilityRole="button" accessibilityLabel="Add new reminder" onPress={addItem}
              style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryFill,
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
              <Plus color={colors.onPrimary} size={21} strokeWidth={1.8} />
            </SpringPressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')}
              style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center',
                borderRadius: 24, backgroundColor: pressed ? colors.surfaceInset : colors.surface,
                borderWidth: 1, borderColor: colors.border })}>
              <Settings color={colors.textSecondary} size={20} strokeWidth={1.7} />
            </Pressable>
          </View>
        </View>

        {error ? <Text selectable style={{ marginTop: 20, padding: 16, borderRadius: 14, color: colors.danger, backgroundColor: colors.dangerSoft }}>{error.message}</Text> : null}

        {!error ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 18 }}>
          <SpringPressable accessibilityRole="button" accessibilityHint="Opens overdue reminders"
            accessibilityLabel={!updatedAt ? 'Attention, loading' : overdue ? `${overdue} overdue` : 'All caught up'}
            onPress={() => router.push({ pathname: '/items', params: { status: 'overdue' } })}
            style={{ flex: 1, padding: 12, minHeight: 86, justifyContent: 'center', borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.cardBorder }}>
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>Attention</Text>
            <Text style={{ marginTop: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden',
              fontWeight: '600', fontVariant: ['tabular-nums'], color: visibleOverdue ? colors.danger : colors.success,
              backgroundColor: visibleOverdue ? colors.dangerSoft : colors.successSoft }}>
              {!updatedAt ? 'Loading...' : visibleOverdue ? `${visibleOverdue} overdue` : 'All caught up'}
            </Text>
          </SpringPressable>
          <SubscriptionSummary />
        </View> : null}
        {!data.length && !error ? (
          <View style={{ padding: 24, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.surface }}>
            <Text style={{ fontSize: 24, lineHeight: 32, letterSpacing: -0.6, fontWeight: '600', color: colors.text }}>One less thing to keep in mind.</Text>
            <Text style={{ fontSize: 14, lineHeight: 23, color: colors.textSecondary, marginTop: 12 }}>Keep renewals, expiry dates, and important moments together. Start with your first reminder.</Text>
            <Pressable accessibilityRole="button" onPress={addItem} style={({ pressed }) => ({ marginTop: 22, minHeight: 48,
              paddingHorizontal: 18, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
              alignSelf: 'flex-start', backgroundColor: colors.primaryFill, opacity: pressed ? 0.85 : 1 })}>
              <Plus color={colors.onPrimary} size={18} /><Text style={{ color: colors.onPrimary, fontSize: 14, fontWeight: '600' }}>Add first reminder</Text>
            </Pressable>
          </View>
        ) : null}

        {groups.filter(group => group.rows.length).map(group => <Animated.View layout={reflow} key={group.title} style={{ marginBottom: 18 }}>
          <View style={{ marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <Text accessibilityRole="header" style={{ flex: 1, fontSize: 18, lineHeight: 25, letterSpacing: -0.35, fontWeight: '600', color: colors.text }}>{group.title}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/items', params: { status: group.title === 'Overdue' ? 'overdue' : 'upcoming' } })}
              style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', gap: 6, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={{ fontSize: 12, fontWeight: '500', color: colors.primary }}>View all</Text>
              <ArrowRight color={colors.primary} size={14} strokeWidth={1.7} />
            </Pressable>
          </View>
          <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.cardBorder }}>
            {group.rows.slice(0, 4).map((item, index) => <Animated.View key={item.id} layout={reflow}><HomeReminderRow item={item} showDivider={index > 0} onPress={() => openItem(item)} /></Animated.View>)}
          </View>
        </Animated.View>)}
      </View>
    </Animated.ScrollView></BlurTargetView><CompactScrollTitle title="Reminders" offset={offset} blurTarget={blurTarget} /></View>
  </SafeAreaView></TabBlurTarget>;
}
