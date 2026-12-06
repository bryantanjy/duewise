import { useMonthSwipe } from '@/hooks/use-month-swipe';
import DraggablePanel from '@/components/ui/DraggablePanel';
import { useEffect, useRef, useState } from 'react';
import { Modal, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/use-theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { formatDateForDisplay, parseStoredDate, toStoredDate } from '@/utils/item-form';
import { formatReminderTime } from '@/utils/reminder-time';
import { tickSelection } from '@/utils/haptics';

const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const periods = ['AM', 'PM'];
const rowHeight = 48;
const loopBufferRows = 72;

function Wheel({ label, options, index, onChange, loop = false }: {
  label: string; options: string[]; index: number; onChange: (index: number) => void; loop?: boolean;
}) {
  const colors = useTheme();
  const scroll = useRef<ScrollView>(null);
  const initialized = useRef(false);
  const initial = useRef(index);
  const lastSettled = useRef(index);
  const pendingTick = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const bufferCycles = loop ? Math.ceil(loopBufferRows / options.length) : 0;
  const middleRow = bufferCycles * options.length;
  const rowCount = middleRow * 2 + options.length;
  useEffect(() => () => clearTimeout(pendingTick.current), []);

  const clamp = (value: number) => Math.max(0, Math.min(options.length - 1, value));
  const optionAt = (row: number) => loop ? ((row % options.length) + options.length) % options.length : clamp(row);
  const rowAt = (offset: number) => Math.round(offset / rowHeight);
  function settle(row: number) {
    clearTimeout(pendingTick.current);
    const next = optionAt(row);
    if (loop && (row < options.length || row >= rowCount - options.length)) {
      scroll.current?.scrollTo({ y: (middleRow + next) * rowHeight, animated: false });
    }
    if (next === lastSettled.current) return;
    lastSettled.current = next;
    tickSelection();
  }
  function select(row: number, feedback = true) {
    const next = optionAt(row);
    scroll.current?.scrollTo({ y: (middleRow + next) * rowHeight, animated: false });
    onChange(next);
    if (feedback) settle(middleRow + next);
  }
  return <View style={{ flex: 1 }} accessible accessibilityRole="adjustable" accessibilityLabel={label}
    accessibilityValue={{ text: options[index], min: 0, max: options.length - 1, now: index }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={({ nativeEvent }) => select(index + (nativeEvent.actionName === 'increment' ? 1 : -1))}>
    <ScrollView ref={scroll} nestedScrollEnabled showsVerticalScrollIndicator={false} snapToInterval={rowHeight}
      decelerationRate="fast" bounces={false} scrollEventThrottle={16}
      onContentSizeChange={() => { if (!initialized.current) { initialized.current = true; select(initial.current, false); } }}
      onScroll={({ nativeEvent }) => onChange(optionAt(rowAt(nativeEvent.contentOffset.y)))}
      onScrollBeginDrag={() => clearTimeout(pendingTick.current)}
      onScrollEndDrag={({ nativeEvent }) => {
        const row = rowAt(nativeEvent.contentOffset.y);
        clearTimeout(pendingTick.current);
        pendingTick.current = setTimeout(() => settle(row), 150);
      }}
      onMomentumScrollBegin={() => clearTimeout(pendingTick.current)}
      onMomentumScrollEnd={({ nativeEvent }) => settle(rowAt(nativeEvent.contentOffset.y))}
      contentContainerStyle={{ paddingVertical: rowHeight }}>
      {Array.from({ length: rowCount }, (_, row) => {
        const option = optionAt(row);
        return <Pressable key={row} onPress={() => select(row)} style={{ height: rowHeight, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 22, fontVariant: ['tabular-nums'], color: option === index ? colors.text : colors.textSecondary }}>{options[option]}</Text>
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

export default function SchedulePicker({ mode, date, time, minimumDate, onClose, onDone }: {
  mode: 'date' | 'time'; date: string; time: string; minimumDate?: string; onClose: () => void; onDone: (value: string) => void;
}) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [day, setDay] = useState(() => parseStoredDate(date) ?? new Date());
  const [month, setMonth] = useState(() => new Date(day.getFullYear(), day.getMonth(), 1));
  const [h, m] = time.split(':').map(Number);
  const [hour, setHour] = useState((h + 11) % 12);
  const [minute, setMinute] = useState(m);
  const [period, setPeriod] = useState(Number(h >= 12));
  const timeValue = String((hour + 1) % 12 + period * 12).padStart(2, '0') + ':' + minutes[minute];
  const value = mode === 'time' ? timeValue : toStoredDate(day);
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  function action(label: string, press: () => void, primary = false, spokenLabel = label) {
    return <Pressable accessibilityRole="button" accessibilityLabel={spokenLabel} onPress={press} style={({ pressed }) => ({
      minHeight: 46, minWidth: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center',
      backgroundColor: primary ? colors.primaryFill : 'transparent', borderRadius: 23, opacity: pressed ? 0.65 : 1 })}>
      <Text style={{ color: primary ? colors.onPrimary : colors.primary, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>;
  }
  function moveMonth(offset: number) { setMonth(current => new Date(current.getFullYear(), current.getMonth() + offset, 1)); }
  const { translateX, navigate, swipe } = useMonthSwipe(moveMonth);
  return <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'flex-end', paddingTop: insets.top }}>
      <Pressable accessible={false} onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: insets.bottom, backgroundColor: colors.surfaceRaised }} />
      <DraggablePanel onDismiss={onClose} accessibilityViewIsModal style={{ maxHeight: '100%', width: '100%', maxWidth: 500, alignSelf: 'center', paddingHorizontal: 18,
        paddingTop: 12, paddingBottom: Math.max(insets.bottom, 14), borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colors.surfaceRaised }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontWeight: '600', fontSize: 20 }}>{mode === 'time' ? 'Reminder time' : 'Due date'}</Text>
          {action('Cancel', onClose)}
        </View>
        {mode === 'time' ? <View style={{ height: rowHeight * 3, flexDirection: 'row', marginVertical: 18 }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: rowHeight, height: rowHeight, borderRadius: 12, backgroundColor: colors.primarySoft }} />
          <Wheel label="Hour" options={hours} index={hour} onChange={setHour} loop />
          <Wheel label="Minute" options={minutes} index={minute} onChange={setMinute} loop />
          <Wheel label="Period" options={periods} index={period} onChange={setPeriod} />
        </View> : <ScrollView style={{ flexShrink: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {action('<', () => navigate(-1), false, 'Previous month')}
          <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
          {action('>', () => navigate(1), false, 'Next month')}
        </View><View {...swipe.panHandlers} style={{ overflow: 'hidden' }}><Animated.View style={{ transform: [{ translateX }], flexDirection: 'row', flexWrap: 'wrap' }}>
          {Array.from({ length: 7 }, (_, i) => <Text key={i} style={{ width: '14.2857%', textAlign: 'center', paddingVertical: 8, color: colors.textSecondary }}>{new Date(2024, 0, 7 + i).toLocaleDateString(undefined, { weekday: 'narrow' })}</Text>)}
          {Array.from({ length: month.getDay() }, (_, i) => <View key={'blank' + i} style={{ width: '14.2857%' }} />)}
          {Array.from({ length: dayCount }, (_, i) => {
            const candidate = new Date(month.getFullYear(), month.getMonth(), i + 1);
            const key = toStoredDate(candidate);
            const selected = key === value;
            const disabled = Boolean(minimumDate && key < minimumDate);
            return <Pressable key={key} accessibilityRole="button" disabled={disabled} accessibilityState={{ selected, disabled }} accessibilityLabel={formatDateForDisplay(key)}
              onPress={() => setDay(candidate)} style={{ opacity: disabled ? 0.4 : 1, width: '14.2857%', minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.primaryFill : 'transparent', borderRadius: 24 }}>
              <Text style={{ color: selected ? colors.onPrimary : colors.text }}>{i + 1}</Text>
            </Pressable>;
          })}
        </Animated.View></View></ScrollView>}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <Text style={{ flex: 1, color: colors.textSecondary }}>{mode === 'date' ? formatDateForDisplay(value) : formatReminderTime(value)}</Text>
          {action('Done', () => onDone(value), true)}
        </View>
      </DraggablePanel>
    </View>
  </Modal>;
}
