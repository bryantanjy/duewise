import { tickSelection } from '@/utils/haptics';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import Archive from 'lucide-react-native/icons/archive';
import BellRing from 'lucide-react-native/icons/bell-ring';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import Database from 'lucide-react-native/icons/database';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Download from 'lucide-react-native/icons/download';
import Upload from 'lucide-react-native/icons/upload';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, ActivityIndicator, FlatList, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Button from '@/components/ui/Button';
import { useAppearance } from '@/contexts/appearance';
import { useReminderStatus } from '@/hooks/use-reminder-status';
import { openNotificationSettings } from '@/services/notification-settings';
import { useTheme } from '@/hooks/use-theme';
import type { backupPreview, Backup } from '@/utils/backup';
import { widgetSetupErrorMessage } from '@/utils/widget-setup-error';
import { createBackup, previewBackup, restoreBackup } from '@/services/backup';
import { chooseBackupFile, exportBackupFile } from '@/services/backup-files';

const appearanceOptions = ['system', 'light', 'dark'] as const;
const appearanceGap = 4;

export default function SettingsScreen() {
  const colors = useTheme();
  const deviceStatus = useReminderStatus('');
  const { preference, setPreference } = useAppearance();
  const selectedAppearance = appearanceOptions.indexOf(preference);
  const appearancePosition = useSharedValue(selectedAppearance);
  const appearanceStretch = useSharedValue(1);
  const previousAppearance = useRef(selectedAppearance);
  const [appearanceWidth, setAppearanceWidth] = useState(0);
  const segmentWidth = Math.max(0, (appearanceWidth - appearanceGap * (appearanceOptions.length - 1)) / appearanceOptions.length);
  useEffect(() => {
    if (previousAppearance.current === selectedAppearance) return;
    previousAppearance.current = selectedAppearance;
    appearancePosition.set(withSpring(selectedAppearance, {
      damping: 24, stiffness: 310, overshootClamping: true, reduceMotion: ReduceMotion.System,
    }));
    appearanceStretch.set(withSequence(ReduceMotion.System,
      withTiming(1.12, { duration: 85, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }),
      withSpring(1, { damping: 20, stiffness: 300, overshootClamping: true, reduceMotion: ReduceMotion.System }),
    ));
  }, [appearancePosition, appearanceStretch, selectedAppearance]);
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: appearancePosition.get() * (segmentWidth + appearanceGap) }, { scaleX: appearanceStretch.get() }],
  }));
  const [message, setMessage] = useState<string>();
  const [widgetBusy, setWidgetBusy] = useState(false);
  const [widgetMessage, setWidgetMessage] = useState<string>();
  const [backupAction, setBackupAction] = useState<'export' | 'choose' | 'restore'>();
  const backupBusy = useRef(false);
  const [backupMessage, setBackupMessage] = useState<string>();
  const [showAdditions, setShowAdditions] = useState(false);
  const [backupError, setBackupError] = useState<string>();
  const [pendingBackup, setPendingBackup] = useState<{
    name: string; backup: Backup; preview: ReturnType<typeof backupPreview>;
  }>();
  async function addWidget() {
    if (widgetBusy) return;
    setWidgetBusy(true);
    try {
      const { addHomeWidget } = await import('@/services/home-widget');
      setWidgetMessage(await addHomeWidget());
    } catch (error) {
      setWidgetMessage(widgetSetupErrorMessage(error));
    } finally {
      setWidgetBusy(false);
    }
  }

  async function handleBackup(action: 'export' | 'choose' | 'restore') {
    if (backupBusy.current) return;
    backupBusy.current = true;
    setBackupAction(action);
    setBackupMessage(undefined);
    setBackupError(undefined);
    try {
      if (action === 'export') {
        const name = await exportBackupFile(createBackup());
        if (name) setBackupMessage(`Saved ${name} in your chosen folder. Keep a copy somewhere you can access on your next phone.`);
      } else if (action === 'choose') {
        setShowAdditions(false);
        setPendingBackup(undefined);
        const file = await chooseBackupFile();
        if (file) setPendingBackup({ ...file, preview: previewBackup(file.backup) });
      } else if (pendingBackup) {
        const result = await restoreBackup(pendingBackup.backup);
        setPendingBackup(undefined);
        setBackupMessage(`${result.imported} items restored; ${result.duplicates} matching items skipped. ${result.scheduled} alerts scheduled.${result.unscheduled ? ` ${result.unscheduled} alerts could not be scheduled. Check notification permission and reminder dates, then edit and save affected items.` : ''}`);
      }
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Unable to complete backup operation.');
    } finally {
      backupBusy.current = false;
      setBackupAction(undefined);
    }
  }

  const panel = { borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.surface, overflow: 'hidden' as const };
  const secondary = { color: colors.textSecondary, fontSize: 13, lineHeight: 21 };
  const reviewCount = pendingBackup?.preview.additions.length ?? 0;
  const closeReview = () => { if (!backupBusy.current) { setPendingBackup(undefined); setBackupError(undefined); } };
  const heading = { color: colors.text, fontSize: 15, lineHeight: 23, fontWeight: '600' as const };
  const flatButton = { shadowOpacity: 0, elevation: 0 };
  const filesUnavailable = Platform.OS === 'web';
  return <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.homeBackground }}>
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
      <Pressable accessibilityLabel="Go back" accessibilityRole="button" onPress={() => router.back()}
        style={({ pressed }) => ({ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
        <ChevronLeft color={colors.text} size={24} strokeWidth={1.8} />
      </Pressable>
      <Text accessibilityRole="header" style={{ marginLeft: 8, fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: -0.6, color: colors.text }}>Settings</Text>
    </View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }} showsVerticalScrollIndicator={false}>
      <SectionLabel title="Appearance" />
      <View style={{ ...panel, padding: 4 }}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Appearance"
          onLayout={({ nativeEvent }) => setAppearanceWidth(nativeEvent.layout.width)}
          style={{ flexDirection: 'row', gap: appearanceGap }}>
        {segmentWidth > 0 ? <Animated.View pointerEvents="none" style={[{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: segmentWidth,
          borderRadius: 15, backgroundColor: colors.primaryFill,
        }, indicatorStyle]} /> : null}
        {appearanceOptions.map(value => {
          const selected = preference === value;
          return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => { if (!selected) { tickSelection(); setPreference(value); } }} style={({ pressed }) => ({ flex: 1, minHeight: 46, paddingVertical: 8,
              justifyContent: 'center', alignItems: 'center', borderRadius: 15,
              backgroundColor: selected && !segmentWidth ? colors.primaryFill : 'transparent', opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ color: selected ? colors.onPrimary : colors.text, fontSize: 15, fontWeight: selected ? '600' : '400', textTransform: 'capitalize' }}>{value}</Text>
          </Pressable>;
        })}
        </View>
      </View>

      {Platform.OS !== 'web' ? <>
        <SectionLabel title="On this device" />
        <View style={panel}>
          <SettingsRow icon={<BellRing color={colors.textSecondary} size={20} />} title="Notifications"
            description={deviceStatus?.state === 'blocked' ? 'Review alert permissions on this phone.' : 'Manage reminder alerts in phone settings.'}
            onPress={() => { void openNotificationSettings().catch(() => setMessage('Open your phone settings, then Duewise notifications.')); }} />
          <SettingsRow divider icon={<LayoutGrid color={colors.textSecondary} size={20} />} title="Home-screen widget"
            description="See upcoming dates and open a reminder with a tap." loading={widgetBusy} onPress={() => { void addWidget(); }} />
        </View>
        {message ? <Text accessibilityLiveRegion="polite" style={secondary}>{message}</Text> : null}
        {widgetMessage ? <Text accessibilityLiveRegion="polite" style={secondary}>{widgetMessage}</Text> : null}
      </> : null}

      <SectionLabel title="Backup and sync" />
      <View style={panel}>
        <SettingsRow icon={<Database color={colors.textSecondary} size={20} />} title="Cloud sync" description="Sync reminders across your devices." onPress={() => router.push('/cloud-sync')} />
        <SettingsRow divider icon={<Download color={colors.textSecondary} size={20} strokeWidth={1.6} />} title="Save a backup" description="Use this copy to restore on your next phone."
          disabled={Boolean(backupAction) || filesUnavailable} loading={backupAction === 'export'} onPress={() => { void handleBackup('export'); }} />
        <SettingsRow divider icon={<Upload color={colors.textSecondary} size={20} strokeWidth={1.6} />} title="Restore from a backup" description="Review the contents before adding them."
          disabled={Boolean(backupAction) || filesUnavailable} loading={backupAction === 'choose'} onPress={() => { void handleBackup('choose'); }} />
      </View>
      <Text style={{ ...secondary, fontSize: 12, lineHeight: 20, marginTop: 12, paddingHorizontal: 4 }}>Includes reminders, attachments, categories, notes, repeat rules, and history. Temporary snoozes stay on this phone.</Text>
      <Text style={{ ...secondary, fontSize: 12, lineHeight: 20, marginTop: 6, paddingHorizontal: 4 }}>Backup files are not encrypted. Save them somewhere private. On Android, automatic cloud backup and phone transfer are disabled; save a manual backup before changing phones or uninstalling.</Text>
      {filesUnavailable ? <Text style={{ ...secondary, marginTop: 8 }}>File backup and restore are available in the Android and iOS app.</Text> : null}
      {backupMessage ? <Text accessibilityLiveRegion="polite" style={{ ...secondary, marginTop: 12 }}>{backupMessage}</Text> : null}
      {backupError ? <Text accessibilityRole="alert" style={{ ...secondary, color: colors.danger, marginTop: 12 }}>{backupError}</Text> : null}

      <SectionLabel title="Your data" />
      <View style={panel}>
        <SettingsRow icon={<Archive color={colors.textSecondary} size={20} strokeWidth={1.6} />} title="Archived reminders" description="Review, restore, or permanently delete." onPress={() => router.push('/archived')} />
        <SettingsRow divider icon={<ShieldCheck color={colors.textSecondary} size={20} strokeWidth={1.6} />} title="Storage and privacy" description="Reminders are stored on this phone. Cloud uploads start when you enable sync." />
      </View>
      {Constants.expoConfig?.version ? <Text style={{ ...secondary, fontSize: 12, textAlign: 'center', marginTop: 28 }}>Duewise / Version {Constants.expoConfig.version}</Text> : null}
    </ScrollView>
    {pendingBackup ? <Modal visible statusBarTranslucent navigationBarTranslucent onRequestClose={closeReview}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.homeBackground }}>
        <View style={{ width: '100%', maxWidth: 640, flex: 1, alignSelf: 'center', paddingHorizontal: 20 }}>
          <FlatList data={showAdditions ? pendingBackup.preview.additions : []}
            keyExtractor={(_, index) => String(index)} contentContainerStyle={{ paddingVertical: 20 }}
            ListHeaderComponent={<View>
              <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" disabled={Boolean(backupAction)} onPress={closeReview}
                style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
                <ChevronLeft size={20} color={colors.primary} /><Text style={{ color: colors.primary }}>Back</Text>
              </Pressable>
              <Text accessibilityRole="header" style={{ fontSize: 32, fontWeight: '600', letterSpacing: -1, color: colors.text, marginBottom: 18 }}>Review backup</Text>
              <View style={{ ...panel, padding: 16 }}>
                <Text selectable style={heading}>{pendingBackup.name}</Text>
                <Text style={{ ...secondary, marginTop: 4 }}>Created {new Date(pendingBackup.backup.exportedAt).toLocaleString()}</Text>
              </View>
              <Text accessibilityRole="header" style={{ ...heading, fontSize: 20, lineHeight: 28, marginVertical: 14 }}>
                {reviewCount ? 'Ready to restore' : pendingBackup.preview.duplicates ? 'Everything is already here' : 'This backup is empty'}
              </Text>
              <View style={{ ...panel, paddingHorizontal: 16 }}>
                {[
                  ['Active to add', pendingBackup.preview.active],
                  ['Archived to add', pendingBackup.preview.archived],
                  ['Duplicates to skip', pendingBackup.preview.duplicates],
                ].map(([label, count], index) => <View key={label} style={{ minHeight: 50, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: index ? 1 : 0, borderColor: colors.border }}>
                  <Text style={{ flex: 1, color: colors.text }}>{label}</Text><Text style={heading}>{count}</Text>
                </View>)}
                {reviewCount > 0 ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAdditions }} onPress={() => setShowAdditions(open => !open)}
                  style={{ minHeight: 50, justifyContent: 'center', borderTopWidth: 1, borderColor: colors.border }}>
                  <Text style={{ color: colors.primary }}>{showAdditions ? 'Hide reminders' : 'View reminders to add'}</Text>
                </Pressable> : null}
              </View>
            </View>}
            renderItem={({ item }) => <View style={{ paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: colors.border }}>
              <Text style={{ color: colors.text }}>{item.name}</Text>
              {item.archived ? <Text style={secondary}>Archived</Text> : null}
            </View>}
            ListFooterComponent={<Text style={{ ...secondary, marginTop: 14 }}>{reviewCount
              ? 'Your existing reminders stay on this phone. Archived reminders stay archived. Only future alerts will be scheduled.'
              : 'There are no reminders to add from this file.'}</Text>} />
          {backupError ? <Text accessibilityRole="alert" style={{ ...secondary, color: colors.danger }}>{backupError}</Text> : null}
          <View style={{ gap: 4, paddingVertical: 12 }}>
            <Button title={reviewCount ? `Restore ${reviewCount} ${reviewCount === 1 ? 'reminder' : 'reminders'}` : 'Done'}
              fullWidth disabled={Boolean(backupAction)} loading={backupAction === 'restore'}
              onPress={reviewCount ? () => { void handleBackup('restore'); } : closeReview} style={flatButton} />
            {reviewCount > 0 ? <Button title="Cancel" fullWidth variant="ghost" disabled={Boolean(backupAction)} onPress={closeReview} /> : null}
          </View>
        </View>
      </SafeAreaView>
    </Modal> : null}
  </SafeAreaView>;
}

function SectionLabel({ title }: { title: string }) {
  const colors = useTheme();
  return <Text accessibilityRole="header" style={{ marginTop: 24, marginBottom: 12, marginLeft: 4, color: colors.textSecondary, fontSize: 12, lineHeight: 20, fontWeight: '500' }}>{title}</Text>;
}

function SettingsRow({ title, description, icon, onPress, divider, disabled, loading }: {
  title: string; description: string; icon: ReactNode; onPress?: () => void;
  divider?: boolean; disabled?: boolean; loading?: boolean;
}) {
  const colors = useTheme();
  const content = <>
    {divider ? <View style={{ position: 'absolute', top: 0, left: 52, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.divider }} /> : null}
    <View style={{ paddingTop: 2 }}>{icon}</View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ color: colors.text, fontSize: 14, lineHeight: 22, fontWeight: '500' }}>{title}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 19, marginTop: 3 }}>{description}</Text>
    </View>
    {loading ? <ActivityIndicator color={colors.primary} size="small" /> : onPress ? <ChevronRight color={colors.textSecondary} size={17} /> : null}
  </>;
  const style = { minHeight: 84, paddingHorizontal: 18, paddingVertical: 18, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14,
    opacity: disabled ? 0.45 : 1 };
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${description}`} accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(loading) }}
    disabled={disabled || loading} onPress={onPress} style={({ pressed }) => ({ ...style, backgroundColor: pressed ? colors.surfaceInset : colors.surface })}>{content}</Pressable>
    : <View style={style}>{content}</View>;
}
