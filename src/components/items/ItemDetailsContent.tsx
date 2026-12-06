import SpringPressable from '@/components/ui/SpringPressable';
import { DisclosureBody, DisclosureChevron } from '@/components/ui/DisclosureMotion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, findNodeHandle, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { CompletionCheckmark } from '@/components/ui/AnimatedCheckmark';
import Share2 from 'lucide-react-native/icons/share-2';
import Copy from 'lucide-react-native/icons/copy';
import Check from 'lucide-react-native/icons/check';
import Clock from 'lucide-react-native/icons/clock';
import Calendar from 'lucide-react-native/icons/calendar';
import Archive from 'lucide-react-native/icons/archive';
import Trash from 'lucide-react-native/icons/trash';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil } from '@/utils/dates';
import { formatDateForDisplay } from '@/utils/item-form';
import { formatReminderTime, reminderDateFor } from '@/utils/reminder-time';
import { nextFutureOccurrence, repeatLabel } from '@/utils/recurrence';
import { alertScheduleStatus, isMissingFutureAlert, type ReminderDeviceStatus } from '@/utils/reminder-status';
import type { buildRenewalHistoryModel } from '@/utils/item-history-model';

import { formatCost } from '@/utils/subscription-cost';

const completionEntry = FadeInDown.duration(180).reduceMotion(ReduceMotion.System);

export type DetailItem = {
  costMinor?: number | null; costCurrency?: string | null;
  id: number; name: string; categoryName: string | null; categoryColor: string | null;
  targetDate: string; reminderTime: string; repeatType: string; repeatInterval: number;
  dateType: string; importance: string; archived: boolean; notes: string | null;
};
export type DetailReminder = { id: number; daysBefore: number; notificationId: string | null; isSnooze: boolean; enabled: boolean };
export type DetailAction = 'complete' | 'restore' | 'snooze' | 'refresh' | 'archive' | 'delete' | 'calendar' | 'share';
type Props = {
  item: DetailItem; reminders: DetailReminder[]; history: NonNullable<ReturnType<typeof buildRenewalHistoryModel>>[];
  deviceStatus?: ReminderDeviceStatus; nextReminder?: string; activeAction?: DetailAction;
  error?: string; message?: string; completed?: boolean; showDone?: boolean;
  onComplete: () => void; onRestore: () => void; onReschedule: () => void; onEdit: (section: 'notes' | 'cost') => void;
  onCheckSchedule: () => void; onSnooze: () => void; onRefresh: () => void; onSettings: () => void; onArchive: () => void; onDelete: () => void;
  onCalendarExport: () => void;
  onDuplicate: () => void;
  onShare: (anchor?: number) => void;
  attachmentContent?: ReactNode;
};

export default function ItemDetailsContent(props: Props) {
  const { item, reminders, history, deviceStatus, nextReminder, activeAction } = props;
  const colors = useTheme();
  const { fontScale } = useWindowDimensions();
  const [showSchedule, setShowSchedule] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const shareAnchor = useRef<View>(null);
  const busy = Boolean(activeAction);
  const days = daysUntil(item.targetDate);
  const dueStatus = item.archived ? 'Archived' : days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
  const dueColor = item.archived ? colors.textSecondary : days < 0 ? colors.danger : days <= 7 ? colors.warning : colors.textSecondary;
  const repeat = repeatLabel(item.repeatType, item.repeatInterval);
  const schedule = reminders.map(row => {
    const queued = deviceStatus?.notifications.find(entry => entry.id === row.notificationId);
    const scheduledFor = queued?.scheduledFor ?? (!row.isSnooze ? reminderDateFor(item.targetDate, row.daysBefore, item.reminderTime).toISOString() : undefined);
    const input = { ...row, scheduledFor, archived: item.archived, deviceStatus, now };
    return { ...row, scheduledFor, status: alertScheduleStatus(input), missing: isMissingFutureAlert(input) };
  });
  const hasUnscheduled = schedule.some(row => row.missing);
  const hasFutureConfigured = schedule.some(row => row.enabled && !row.isSnooze && row.scheduledFor && Date.parse(row.scheduledFor) > now);
  const hasEnabled = reminders.some(row => row.enabled && !row.isSnooze);
  const nextAlert = nextReminder && deviceStatus?.state === 'ready' && !item.archived ? nextReminder : undefined;
  let completionHint = item.archived ? 'Restore to return this reminder to your active list.' : 'Marking done archives this reminder.';
  if (!item.archived && item.repeatType !== 'none') {
    try { completionHint = `Marking done moves the due date to ${formatDateForDisplay(nextFutureOccurrence(item.targetDate, item.repeatType, item.repeatInterval))}.`; }
    catch { completionHint = 'Edit the repeat schedule before completing this reminder.'; }
  }
  const scheduleMessage = item.archived ? 'Alerts are paused while this item is archived.'
    : !deviceStatus ? 'Checking the notification schedule...'
    : deviceStatus.state === 'blocked' ? deviceStatus.blockedReason === 'channel' ? 'The Duewise reminders channel is turned off.' : deviceStatus.blockedReason === 'channel-missing' ? 'The reminder channel needs to be set up on this phone.' : 'Notifications are disabled on this device.'
    : deviceStatus.state === 'unsupported' ? 'Notifications are unavailable in this environment.'
    : deviceStatus.state === 'error' ? 'The notification schedule could not be verified.'
    : nextAlert ? new Date(nextAlert).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })
    : !hasEnabled ? 'No reminder days are enabled.'
    : hasUnscheduled ? 'A future alert is missing from this phone.'
    : 'No upcoming alert is scheduled.';
  const panel = { backgroundColor: colors.surface, borderColor: colors.cardBorder, borderWidth: 1, borderRadius: 16 };

  return <View>
    <Text accessibilityRole="header" selectable style={{ fontSize: 30, lineHeight: 39, fontWeight: '600', letterSpacing: -0.8, color: colors.text, marginBottom: 6 }}>{item.name}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
      <View style={{ height: 6, width: 6, borderRadius: 3, backgroundColor: item.categoryColor ?? colors.primary }} />
      <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>{item.categoryName ?? 'Uncategorized'}</Text>
      {item.importance === 'high' ? <Text style={{ fontSize: 12, color: colors.danger }}> / High priority</Text> : null}
    </View>


    <View style={{ ...panel, padding: 20, marginTop: 22 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>Due date</Text>
        <Text style={{ fontSize: 12, lineHeight: 19, fontWeight: '500', color: dueColor }}>{dueStatus}</Text>
      </View>
      <Animated.Text key={item.targetDate} entering={completionEntry} style={{ marginTop: 7, fontSize: 25, lineHeight: 33, letterSpacing: -0.6, fontWeight: '500', color: colors.text }}>{formatDateForDisplay(item.targetDate)}</Animated.Text>
      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, marginTop: 17, paddingTop: 14, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Clock size={16} color={colors.textSecondary} strokeWidth={1.7} />
          <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>Reminder time</Text>
        </View>
        <Text style={{ fontSize: 16, lineHeight: 23, fontWeight: '500', color: colors.text }}>{formatReminderTime(item.reminderTime)}</Text>
      </View>
      <View style={{ flexDirection: fontScale > 1.3 ? 'column' : 'row', gap: 8, marginTop: 18 }}>
    <SpringPressable scale={0.96} accessibilityRole="button" accessibilityState={{ disabled: busy || props.showDone, busy }} disabled={busy || props.showDone}
      onPress={item.archived ? props.onRestore : props.onComplete}
      style={({ pressed }) => ({ flexGrow: 1, minHeight: 52, paddingHorizontal: 20, paddingVertical: 12,
        flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', borderRadius: 14,
        backgroundColor: props.showDone ? colors.successSoft : colors.primaryFill, opacity: !props.showDone && busy ? 0.55 : pressed ? 0.85 : 1 })}>
      {props.showDone ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <CompletionCheckmark color={colors.success} /><Text style={{ color: colors.success, fontWeight: '600', fontSize: 15 }}>Done</Text>
      </View> : <>
        {activeAction === 'complete' || activeAction === 'restore' ? <ActivityIndicator color={colors.onPrimary} size="small" /> : <Check size={19} color={colors.onPrimary} />}
        <Text style={{ fontSize: 15, lineHeight: 23, fontWeight: '600', color: colors.onPrimary }}>{item.archived ? activeAction === 'restore' ? 'Restoring...' : 'Restore reminder' : activeAction === 'complete' ? 'Marking done...' : 'Mark done'}</Text>
      </>}
    </SpringPressable>
      {!item.archived ? <QuietAction label="Snooze" icon={<Clock size={16} color={colors.primary} />}
        disabled={busy || deviceStatus?.state !== 'ready'} onPress={props.onSnooze} /> : null}
      </View>
      <Text style={{ marginTop: 12, fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>{completionHint}</Text>
    </View>

    {props.error ? <Text accessibilityRole="alert" selectable style={{ padding: 14, borderRadius: 12, marginTop: 16, fontSize: 13, lineHeight: 21, color: colors.danger, backgroundColor: colors.dangerSoft }}>{props.error}</Text> : null}
    {props.message ? <Animated.View key={props.completed ? 'completion' : 'feedback'} entering={props.completed ? completionEntry : undefined}
      style={{ padding: 14, borderRadius: 12, marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: props.completed ? colors.successSoft : colors.primarySoft }}>
      {props.completed ? <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Check size={19} color={colors.success} />
      </View> : null}
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontSize: 13, lineHeight: 21, color: colors.text }}>{props.message}</Text>
    </Animated.View> : null}

    <SectionTitle>Schedule</SectionTitle>
    <View style={{ ...panel, paddingHorizontal: 18 }}>
      <Text style={{ paddingTop: 16, color: colors.text }}>Repeat: {repeat}</Text>
      {!item.archived ? <TextAction label="Edit date & time" onPress={props.onReschedule} disabled={busy} /> : null}
      <View style={{ paddingTop: 17, paddingBottom: 12 }}>
        <Text style={{ fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>{nextAlert ? deviceStatus?.timing === 'may-be-delayed' ? 'Next alert requested for' : 'Next alert' : 'Notification status'}</Text>
        <Text accessibilityLiveRegion="polite" style={{ marginTop: 5, fontSize: 14, lineHeight: 22, fontWeight: '500', color: colors.text }}>{scheduleMessage}</Text>
      </View>
      {nextAlert ? <Text style={{ marginBottom: 12, fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>Local time on this phone.{deviceStatus?.timing === 'may-be-delayed' ? ' Android may deliver alerts later, especially while the phone is idle.' : ''}</Text> : null}
      {!item.archived && deviceStatus?.state === 'blocked' && deviceStatus.blockedReason !== 'channel-missing' ? <TextAction label="Open notification settings" onPress={props.onSettings} disabled={busy} /> : null}
      {!item.archived && deviceStatus?.state === 'blocked' && deviceStatus.blockedReason === 'channel-missing' && hasFutureConfigured ? <TextAction label={activeAction === 'refresh' ? 'Setting up...' : 'Set up reminder alerts'} onPress={props.onRefresh} disabled={busy} /> : null}
      {!item.archived && deviceStatus?.state === 'ready' && hasUnscheduled ? <View>
        <Text style={{ fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>Retry to schedule the missing future alerts. Past alert times will be skipped.</Text>
        <TextAction label={activeAction === 'refresh' ? 'Scheduling...' : 'Retry future alerts'} onPress={props.onRefresh} disabled={busy} />
      </View> : null}
      {!item.archived && deviceStatus?.state === 'error' ? <View>
        <Text style={{ fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>Your reminder is saved. Check the notification schedule again before making changes.</Text>
        <TextAction label="Check schedule again" onPress={props.onCheckSchedule} disabled={busy} />
      </View> : null}
      {!item.archived && deviceStatus?.state === 'unsupported' ? <Text style={{ paddingBottom: 12, fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>Use an Android or iOS development or installed build to schedule and verify alerts.</Text> : null}
      {!item.archived && ((deviceStatus?.state === 'ready' && !nextAlert && !hasUnscheduled) || (deviceStatus?.blockedReason === 'channel-missing' && !hasFutureConfigured)) ? <View>
        <Text style={{ fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>{hasEnabled ? 'The configured alert times have passed. Choose a future date or adjust your reminder days.' : 'Choose reminder days to receive alerts before or on the due date.'}</Text>
        <TextAction label="Edit date & alerts" onPress={props.onReschedule} disabled={busy} />
      </View> : null}
      {reminders.length > 0 ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSchedule }}
        onPress={() => setShowSchedule(!showSchedule)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ fontSize: 13, lineHeight: 20, color: colors.primary }}>{showSchedule ? 'Hide' : 'View'} schedule ({reminders.length})</Text>
        <DisclosureChevron expanded={showSchedule} color={colors.primary} size={16} />
      </Pressable> : <Text style={{ paddingBottom: 17, fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>No reminder days configured.</Text>}
      <DisclosureBody expanded={showSchedule}>{schedule.slice().sort((a, b) => b.daysBefore - a.daysBefore).map((row) => {
        const status = row.status;
        return <View key={row.id} style={{ paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 13, lineHeight: 20, color: colors.text }}>{row.isSnooze ? 'Extra snooze alert' : row.daysBefore === 0 ? 'On the due date' : `${row.daysBefore} ${row.daysBefore === 1 ? 'day' : 'days'} before`}</Text>
            {row.scheduledFor ? <Text style={{ marginTop: 3, fontSize: 12, lineHeight: 19, color: colors.textSecondary }}>{new Date(row.scheduledFor).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Text> : null}
          </View>
          <Text style={{ fontSize: 12, lineHeight: 20, color: status === 'Scheduled' ? colors.success : colors.textSecondary }}>{status}</Text>
        </View>;
      })}</DisclosureBody>
    </View>

    <SectionTitle>Details</SectionTitle>
    <View style={{ ...panel, paddingHorizontal: 16 }}>
      {item.notes ? <DetailRow title="Notes"><Text selectable style={{ color: colors.text }}>{item.notes}</Text></DetailRow>
        : !item.archived ? <TextAction label="+ Add note" disabled={busy} onPress={() => props.onEdit('notes')} /> : null}
      {item.costMinor != null && item.costCurrency ? <DetailRow title="Cost"><Text style={{ color: colors.text, fontVariant: ['tabular-nums'] }}>{formatCost(item.costMinor, item.costCurrency)} per occurrence</Text></DetailRow>
        : !item.archived ? <TextAction label="+ Add cost" disabled={busy} onPress={() => props.onEdit('cost')} /> : null}
      {props.attachmentContent}
      {history.length ? <DetailRow title="Renewal history">{history.map(entry => <View key={entry.id} style={{ marginBottom: 10 }}>
        <Text style={{ color: colors.text }}>From {entry.previousDate} to {entry.newDate}</Text><Text style={{ color: colors.textSecondary }}>{entry.changedAt}</Text>
      </View>)}</DetailRow> : null}
      <DetailRow title="Reminder settings"><Text style={{ color: colors.text }}>Date type: {item.dateType}{'\n'}Priority: {item.importance}</Text></DetailRow>
    </View>

    {Platform.OS !== 'web' && !item.archived ? <View style={{ marginTop: 22, ...panel, paddingHorizontal: 18, paddingVertical: 6 }}>
      <TextAction label={activeAction === 'calendar' ? 'Opening calendar...' : 'Add to calendar'}
        icon={<Calendar size={17} color={colors.primary} />} onPress={props.onCalendarExport} disabled={busy} />
      <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 19, marginBottom: 10 }}>Review one event for this due date before saving. Later changes do not sync.</Text>
    </View> : null}

    {Platform.OS !== 'web' ? <View ref={shareAnchor} collapsable={false} style={{ marginTop: 22, ...panel, paddingHorizontal: 18, paddingVertical: 6 }}>
      <TextAction label={activeAction === 'share' ? 'Opening share sheet...' : 'Share reminder'} icon={<Share2 size={17} color={colors.primary} />}
        onPress={() => props.onShare(findNodeHandle(shareAnchor.current) ?? undefined)} disabled={busy} />
      <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 19, marginBottom: 10 }}>Share the name, due date, repeat schedule, and cost. Notes and attachments stay private.</Text>
    </View> : null}
    <SectionTitle>Manage reminder</SectionTitle>
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
      <TextAction label="Duplicate reminder" icon={<Copy size={17} color={colors.primary} />} onPress={props.onDuplicate} disabled={busy} />
      {!item.archived ? <TextAction label={activeAction === 'archive' ? 'Archiving...' : 'Archive reminder'} icon={<Archive size={17} color={colors.textSecondary} />} onPress={props.onArchive} disabled={busy} muted /> : null}
      <TextAction label={activeAction === 'delete' ? 'Deleting...' : 'Delete permanently'} icon={<Trash size={17} color={colors.danger} />} onPress={props.onDelete} disabled={busy} danger />
    </View>
  </View>;
}

export function DetailRow({ title, children, initiallyOpen = false }: { title: string; children: ReactNode; initiallyOpen?: boolean }) {
  const colors = useTheme();
  const [open, setOpen] = useState(initiallyOpen);
  return <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      style={{ minHeight: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={{ color: colors.text, fontSize: 16 }}>{title}</Text>
      <DisclosureChevron expanded={open} color={colors.textSecondary} size={16} />
    </Pressable>
    <DisclosureBody expanded={open}><View style={{ paddingBottom: 16 }}>{children}</View></DisclosureBody>
  </View>;
}

function SectionTitle({ children }: { children: ReactNode }) {
  const colors = useTheme();
  return <Text accessibilityRole="header" style={{ marginTop: 28, marginBottom: 12, fontSize: 17, lineHeight: 25, fontWeight: '600', letterSpacing: -0.3, color: colors.text }}>{children}</Text>;
}
function QuietAction({ label, icon, disabled, onPress }: { label: string; icon: ReactNode; disabled: boolean; onPress: () => void }) {
  const colors = useTheme();
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => ({ flex: 1, minHeight: 52, paddingVertical: 11, paddingHorizontal: 5, gap: 6, alignItems: 'center', justifyContent: 'center',
      borderRadius: 12, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: pressed ? colors.surfaceInset : colors.surfaceRaised === '#F9F9FB' ? colors.background : colors.surfaceRaised, opacity: disabled ? 0.45 : 1 })}>
    {icon}<Text style={{ fontSize: 12, lineHeight: 18, color: colors.text }}>{label}</Text>
  </Pressable>;
}
function TextAction({ label, icon, disabled, onPress, danger, muted }: { label: string; icon?: ReactNode; disabled: boolean; onPress: () => void; danger?: boolean; muted?: boolean }) {
  const colors = useTheme();
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 48, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
    {icon}<Text style={{ flex: 1, fontSize: 13, lineHeight: 21, color: danger ? colors.danger : muted ? colors.textSecondary : colors.primary }}>{label}</Text>
  </Pressable>;
}
