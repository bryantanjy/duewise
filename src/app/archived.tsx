import { useDialog } from '@/components/ui/Dialog';
import { count, desc, eq, sql } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import ArchiveRestore from 'lucide-react-native/icons/archive-restore';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ExternalLink from 'lucide-react-native/icons/external-link';
import Trash from 'lucide-react-native/icons/trash';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Card from '@/components/ui/Card';
import { db } from '@/db';
import { categories, items, reminders } from '@/db/schema';
import { deleteItem, restoreItem } from '@/services/items';
import { buildArchivedItemModel } from '@/utils/archived-item-model';
import { formatReminderTime, reminderDateFor } from '@/utils/reminder-time';
import { formatDateForDisplay } from '@/utils/item-form';
import { useTheme } from '@/hooks/use-theme';

const archivedItemsQuery = db
  .select({
    categoryColor: categories.color,
    categoryName: categories.name,
    id: items.id,
    importance: items.importance,
    name: items.name,
    reminderCount: count(reminders.id),
    reminderTime: items.reminderTime,
    savedDays: sql<string | null>`group_concat(case when ${reminders.isSnooze} = 0 then ${reminders.daysBefore} end)`,
    repeatType: items.repeatType,
    repeatInterval: items.repeatInterval,
    targetDate: items.targetDate,
  })
  .from(items)
  .leftJoin(categories, eq(items.categoryId, categories.id))
  .leftJoin(reminders, eq(reminders.itemId, items.id))
  .where(eq(items.archived, true))
  .groupBy(
    items.id,
    items.name,
    items.importance,
    items.repeatType,
    items.repeatInterval,
    items.targetDate,
    items.reminderTime,
    categories.name,
    categories.color,
  )
  .orderBy(desc(items.updatedAt));

export default function ArchivedItemsScreen() {
  const colors = useTheme();
  const showDialog = useDialog();
  const { data, error, updatedAt } = useLiveQuery(archivedItemsQuery);
  const models = useMemo(() => data.map(row => ({ ...buildArchivedItemModel(row), reminderTime: row.reminderTime, savedDays: row.savedDays })), [data]);
  const [activeItemId, setActiveItemId] = useState<number>();
  const [activeAction, setActiveAction] = useState<'delete' | 'restore'>();
  const [actionError, setActionError] = useState<string>();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  async function handleRestore(itemId: number) {
    setActiveItemId(itemId);
    setActiveAction('restore');
    setActionError(undefined);
    try {
      const result = await restoreItem(itemId);
      router.replace({
        pathname: '/item/[id]',
        params: {
          id: String(result.itemId),
          restored: '1',
          scheduled: String(result.scheduledReminderCount),
          skipped: String(result.skippedReminderCount),
        },
      });
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : 'Unable to restore item.');
    } finally {
      setActiveItemId(undefined);
      setActiveAction(undefined);
    }
  }

  function confirmDelete(itemId: number, itemName: string) {
    showDialog(
      'Delete this item permanently?',
      `“${itemName}” and its renewal history will be removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete permanently',
          style: 'destructive',
          onPress: async () => {
            setActiveItemId(itemId);
            setActiveAction('delete');
            setActionError(undefined);
            try {
              await deleteItem(itemId);
            } catch (caughtError) {
              setActionError(
                caughtError instanceof Error ? caughtError.message : 'Unable to delete item.',
              );
            } finally {
              setActiveItemId(undefined);
              setActiveAction(undefined);
            }
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable
          accessibilityLabel="Back to settings"
          accessibilityRole="button"
          className="min-h-12 flex-row items-center pr-3 active:opacity-70"
          onPress={() => {
            router.back();
          }}>
          <ChevronLeft color={colors.primary} size={22} strokeWidth={2.2} />
          <Text className="text-sm font-bold text-app-primary">Settings</Text>
        </Pressable>
        <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: colors.primarySoft }}>
          <Text className="text-xs font-bold text-app-primary">{models.length} archived</Text>
        </View>
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={models}
        keyExtractor={(item) => String(item.id)}
        extraData={{ activeItemId, activeAction }}
        initialNumToRender={8}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 64, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View style={{ paddingBottom: 24 }}>
          <Text accessibilityRole="header" className="text-3xl font-semibold tracking-tight text-app-text">Archived reminders</Text>
          {error ? (
            <Text selectable className="mt-6 rounded-2xl bg-app-danger-soft p-4 text-app-danger">
              {error.message}
            </Text>
          ) : null}
          {actionError ? (
            <Text selectable className="mt-4 rounded-2xl bg-app-danger-soft p-4 text-app-danger">
              {actionError}
            </Text>
          ) : null}

        </View>}
        ListEmptyComponent={!updatedAt && !error ? <ActivityIndicator accessibilityLabel="Loading archived reminders" color={colors.primary} style={{ padding: 32 }} /> : !error ? (
          <Card className="mt-8 items-center p-8 text-center">
            <View
              className="h-14 w-14 items-center justify-center rounded-3xl"
              style={{ backgroundColor: colors.primarySoft }}>
              <ArchiveRestore color={colors.primary} size={26} />
            </View>
            <Text className="mt-4 text-xl font-bold text-app-text">No archived reminders</Text>
            <Text className="mt-2 text-center text-xs leading-5 text-app-muted">
              Completed one-time reminders and reminders you archive will appear here.
            </Text>
          </Card>
        ) : null}
        renderItem={({ item }) => {
          const isActive = activeItemId === item.id;
          const days = item.savedDays?.split(',').map(Number) ?? [];
          const future = days.filter(day => reminderDateFor(item.targetDate, day, item.reminderTime).getTime() > now).length;
          const alertSummary = future === 1 ? '1 future alert can be scheduled.'
            : future > 1 ? `${future} future alerts can be scheduled.`
            : days.length ? 'All saved alert times have passed.' : 'No alerts are saved.';
          return (
            <Card className="p-5" style={{ marginBottom: 14 }}>
              <View className="flex-row items-start justify-between">
                <View className="min-w-0 flex-1 pr-3">
                  <View className="flex-row items-center">
                    <View
                      className="mr-2 h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.categoryColor }}
                    />
                    <Text className="text-[11px] font-bold uppercase tracking-[1.2px] text-app-muted">
                      {item.categoryName}
                    </Text>
                  </View>
                  <Text className="mt-1.5 text-xl font-bold text-app-text" numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </View>

              <View
                className="mt-4 rounded-2xl p-3"
                style={{ backgroundColor: colors.surfaceInset }}>
                <Text className="text-sm font-bold text-app-text">
                  Due {formatDateForDisplay(item.targetDate)} at {formatReminderTime(item.reminderTime)}
                </Text>
                <Text className="mt-0.5 text-xs text-app-muted">Restore keeps this due date. {alertSummary}</Text>
              </View>

              <View className="mt-4 flex-row gap-2.5">
                <Pressable
                  accessibilityRole="button"
                  className="min-h-12 flex-1 flex-row items-center justify-center rounded-2xl active:opacity-75 disabled:opacity-40"
                  accessibilityState={{ disabled: activeItemId !== undefined, busy: isActive && activeAction === 'restore' }}
                  disabled={activeItemId !== undefined}
                  onPress={() => handleRestore(item.id)}
                  style={{ backgroundColor: colors.primaryFill }}>
                  <ArchiveRestore color={colors.onPrimary} size={16} />
                  <Text className="ml-2 text-sm font-semibold" style={{ color: colors.onPrimary }}>
                    {isActive && activeAction === 'restore' ? 'Restoring...' : 'Restore'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  className="min-h-12 flex-1 flex-row items-center justify-center rounded-2xl border active:opacity-75 disabled:opacity-40"
                  accessibilityState={{ disabled: activeItemId !== undefined }}
                  disabled={activeItemId !== undefined}
                  onPress={() => {
                    router.push({ pathname: '/item/[id]', params: { id: String(item.id) } });
                  }}
                  style={{ borderColor: colors.border }}>
                  <ExternalLink color={colors.textSecondary} size={15} />
                  <Text className="ml-2 text-xs font-bold text-app-text">Details</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Permanently delete ${item.name}`}
                  accessibilityRole="button"
                  className="h-12 w-12 items-center justify-center rounded-xl active:opacity-70 disabled:opacity-40"
                  accessibilityState={{ disabled: activeItemId !== undefined, busy: isActive && activeAction === 'delete' }}
                  disabled={activeItemId !== undefined}
                  onPress={() => confirmDelete(item.id, item.name)}
                  style={{ backgroundColor: colors.dangerSoft, borderRadius: 24 }}
                  >
                  <Trash color={colors.danger} size={16} />
                </Pressable>
              </View>
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}
