import { withDataGate } from './data-gate';
import { reminderDateFor } from '../utils/reminder-time';
import { validateCost } from '@/utils/subscription-cost';
import { eq } from 'drizzle-orm';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

import { db } from '@/db';
import { categories, itemHistory, items, notificationCleanup, reminders } from '@/db/schema';
import type { ReminderNotificationContext } from '@/utils/reminder-notification-copy';
import {
  createItemOperations,
  type ItemOperationRepository,
  type StoredReminder,
} from '@/services/item-operations';
import {
  enqueueNotificationCleanup,
  processNotificationCleanup,
} from '@/services/notification-cleanup';
import { notificationRuntimeSupported } from '@/utils/notification-runtime';
import { resolveSnoozeDate, type SnoozeChoice } from '@/utils/snooze';

export { itemOperationResult, oldNotificationIds } from '@/services/item-operations';
export { archivedReminderRows } from '@/services/item-operations';

type NotificationService = typeof import('./notifications');

async function loadNotificationService(): Promise<NotificationService | undefined> {
  const runningInAndroidExpoGo = Platform.OS === 'android' && isRunningInExpoGo();
  if (!notificationRuntimeSupported(Platform.OS, runningInAndroidExpoGo)) return undefined;
  return import('./notifications');
}

export type CreateItemInput = {
  costMinor?: number | null;
  costCurrency?: string | null;
  categoryId: number;
  dateType: string;
  importance: string;
  name: string;
  notes?: string;
  reminderDays: number[];
  repeatType: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
  repeatInterval?: number;
  targetDate: string;
  reminderTime?: string;
};

export type CreateItemResult = {
  itemId: number;
  scheduledReminderCount: number;
  skippedReminderCount: number;
};

type ItemTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function itemValues(input: CreateItemInput) {
  return {
    ...validateCost(input.costMinor, input.costCurrency),
    categoryId: input.categoryId,
    dateType: input.dateType,
    importance: input.importance,
    name: input.name.trim(),
    notes: input.notes?.trim() || null,
    repeatType: input.repeatType,
    repeatInterval: input.repeatInterval ?? 1,
    targetDate: input.targetDate,
    reminderTime: input.reminderTime ?? '09:00',
  };
}

function insertReminders(tx: ItemTransaction, itemId: number, rows: StoredReminder[]) {
  if (rows.length > 0) {
    tx.insert(reminders).values(rows.map((row) => ({ ...row, itemId }))).run();
  }
}

function replaceReminders(tx: ItemTransaction, itemId: number, rows: StoredReminder[]) {
  tx.delete(reminders).where(eq(reminders.itemId, itemId)).run();
  insertReminders(tx, itemId, rows);
}

function enqueueOldIds(tx: ItemTransaction, ids: string[]) {
  if (ids.length > 0) {
    tx.insert(notificationCleanup)
      .values(ids.map((notificationId) => ({ notificationId })))
      .onConflictDoNothing().run();
  }
}

// Expo's Drizzle driver commits when this synchronous callback returns.
// Every query is executed with .run()/.all(); no scheduling or await occurs in it.
const repository: ItemOperationRepository = {
  async createItemRecord(input) {
    return db.transaction((tx) => {
      const [created] = tx.insert(items).values(itemValues(input)).returning({ id: items.id }).all();
      return created.id;
    });
  },
  async getItemBundle(itemId) {
    return db.transaction((tx) => {
      const [item] = tx.select().from(items).where(eq(items.id, itemId)).all();
      if (!item) return undefined;
      const rows = tx.select({ daysBefore: reminders.daysBefore, notificationId: reminders.notificationId, isSnooze: reminders.isSnooze })
        .from(reminders).where(eq(reminders.itemId, itemId)).orderBy(reminders.id).all();
      return { item, reminders: rows };
    });
  },
  async commitCreatedReminders(itemId, rows) {
    db.transaction((tx) => insertReminders(tx, itemId, rows));
  },
  async commitRescheduledReminders(itemId, rows, oldIds) {
    db.transaction((tx) => {
      replaceReminders(tx, itemId, rows);
      enqueueOldIds(tx, oldIds);
    });
  },
  async commitEdit({ input, itemId, oldNotificationIds: ids, reminders: rows }) {
    db.transaction((tx) => {
      tx.update(items).set({ ...itemValues(input), updatedAt: new Date().toISOString() })
        .where(eq(items.id, itemId)).run();
      replaceReminders(tx, itemId, rows);
      enqueueOldIds(tx, ids);
    });
  },
  async commitRenew({ itemId, newTargetDate, oldNotificationIds: ids, previousTargetDate, reminders: rows }) {
    db.transaction((tx) => {
      tx.insert(itemHistory).values({
        action: 'renewed', itemId, newDate: newTargetDate, previousDate: previousTargetDate,
      }).run();
      tx.update(items).set({ targetDate: newTargetDate, updatedAt: new Date().toISOString() })
        .where(eq(items.id, itemId)).run();
      replaceReminders(tx, itemId, rows);
      enqueueOldIds(tx, ids);
    });
  },
  async commitArchive({ itemId, oldNotificationIds: ids }) {
    db.transaction((tx) => {
      tx.update(items).set({ archived: true, updatedAt: new Date().toISOString() })
        .where(eq(items.id, itemId)).run();
      tx.update(reminders).set({ notificationId: null }).where(eq(reminders.itemId, itemId)).run();
      enqueueOldIds(tx, ids);
    });
  },
  async commitRestore({ itemId, reminders: rows }) {
    db.transaction((tx) => {
      tx.update(items).set({ archived: false, updatedAt: new Date().toISOString() })
        .where(eq(items.id, itemId)).run();
      replaceReminders(tx, itemId, rows);
    });
  },
  async commitDelete({ itemId, oldNotificationIds: ids }) {
    db.transaction((tx) => {
      enqueueOldIds(tx, ids);
      tx.delete(items).where(eq(items.id, itemId)).run();
    });
  },
  async deleteProvisionalItem(itemId) {
    db.transaction((tx) => {
      tx.delete(items).where(eq(items.id, itemId)).run();
    });
  },
};

function notificationContext(item: {
  categoryId?: number | null; costMinor?: number | null; costCurrency?: string | null; repeatType: string; repeatInterval?: number;
}): ReminderNotificationContext {
  const category = item.categoryId == null ? undefined
    : db.select({ name: categories.name }).from(categories).where(eq(categories.id, item.categoryId)).get();
  return { categoryName: category?.name, costMinor: item.costMinor, costCurrency: item.costCurrency,
    repeatType: item.repeatType, repeatInterval: item.repeatInterval };
}

const operations = createItemOperations({
  repository,
  schedule: async (input) => {
    const service = await loadNotificationService();
    if (!service) return null;
    const { draftContext, ...reminder } = input;
    const item = draftContext ?? db.select().from(items).where(eq(items.id, input.itemId)).get();
    return service.deviceNotificationAdapter.schedule({ ...reminder, context: item ? notificationContext(item) : undefined });
  },
  cleanup: async (ids) => {
    await enqueueNotificationCleanup(ids);
    await processNotificationCleanup();
  },
});

async function reportCompensationFailure<T>(operation: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Error && 'compensationErrors' in error) {
      console.error(`Unable to complete compensation for ${operation}.`, error.compensationErrors);
    }
    throw error;
  }
}

// Keep UI and notification actions for the same item in order across asynchronous scheduling.
const pendingMutations = new Map<number, Promise<void>>();
async function withItemMutation<T>(itemId: number, work: () => Promise<T>): Promise<T> {
  const previous = pendingMutations.get(itemId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => { release = resolve; });
  pendingMutations.set(itemId, current);
  await previous;
  try { return await withDataGate(work); }
  finally {
    release();
    if (pendingMutations.get(itemId) === current) pendingMutations.delete(itemId);
  }
}

export async function createItem(input: CreateItemInput): Promise<CreateItemResult> {
  return withDataGate(() => reportCompensationFailure('createItem', () => operations.createItem(input)));
}

export async function rescheduleItem(itemId: number): Promise<CreateItemResult> {
  return withItemMutation(itemId, () => reportCompensationFailure('rescheduleItem', () => operations.rescheduleItem(itemId)));
}

export function repairSyncedAlerts(itemId: number): Promise<number> {
  return withItemMutation(itemId, async () => {
    const item = db.select().from(items).where(eq(items.id, itemId)).get();
    if (!item || item.archived) return 0;
    const rows = db.select().from(reminders).where(eq(reminders.itemId, itemId)).all();
    let missing = 0;
    for (const row of rows) {
      if (row.isSnooze || !row.enabled || row.notificationId) continue;
      if (reminderDateFor(item.targetDate, row.daysBefore, item.reminderTime).getTime() <= Date.now()) continue;
      const service = await loadNotificationService();
      const id = await service?.deviceNotificationAdapter.schedule({
        itemId, itemName: item.name, targetDate: item.targetDate,
        reminderTime: item.reminderTime, daysBefore: row.daysBefore,
        context: notificationContext(item),
      });
      if (!id) { missing++; continue; }
      try {
        db.update(reminders).set({ notificationId: id }).where(eq(reminders.id, row.id)).run();
      } catch (error) {
        await enqueueNotificationCleanup([id]);
        throw error;
      }
    }
    return missing;
  });
}

export async function updateItem(itemId: number, input: CreateItemInput): Promise<CreateItemResult> {
  return withItemMutation(itemId, () => reportCompensationFailure('updateItem', () => operations.updateItem(itemId, input)));
}

export async function renewItem(itemId: number): Promise<CreateItemResult> {
  return withItemMutation(itemId, () => reportCompensationFailure('renewItem', () => operations.renewItem(itemId)));
}

export async function archiveItem(itemId: number): Promise<void> {
  return withItemMutation(itemId, () => reportCompensationFailure('archiveItem', () => operations.archiveItem(itemId)));
}

export async function restoreItem(itemId: number): Promise<CreateItemResult> {
  return withItemMutation(itemId, () => reportCompensationFailure('restoreItem', () => operations.restoreItem(itemId)));
}

export async function deleteItem(itemId: number): Promise<void> {
  return withItemMutation(itemId, () => reportCompensationFailure('deleteItem', () => operations.deleteItem(itemId)));
}


export async function completeItem(itemId: number, expectedTargetDate?: string) {
  return withItemMutation(itemId, async () => {
    const bundle = await repository.getItemBundle(itemId);
    if (!bundle || bundle.item.archived || (expectedTargetDate && bundle.item.targetDate !== expectedTargetDate)) return;
    if (bundle.item.repeatType === 'none') await operations.archiveItem(itemId);
    else await operations.renewItem(itemId);
  });
}

export async function snoozeItem(itemId: number, expectedTargetDate: string, requestId: string, choice: SnoozeChoice = 'hour') {
  return withItemMutation(itemId, () => snoozeItemUnlocked(itemId, expectedTargetDate, requestId, choice));
}

async function snoozeItemUnlocked(itemId: number, expectedTargetDate: string, requestId: string, choice: SnoozeChoice) {
  const bundle = await repository.getItemBundle(itemId);
  if (!bundle || bundle.item.archived || bundle.item.targetDate !== expectedTargetDate) return;
  const notificationId = `duewise_snooze_${requestId}`;
  if (bundle.reminders.some((row) => row.notificationId === notificationId)) return;
  const service = await loadNotificationService();
  if (!service) throw new Error('Notifications are unavailable in this environment.');
  const scheduledFor = resolveSnoozeDate(choice, bundle.item.reminderTime);
  const createdId = await service.scheduleSnoozedReminder({ itemId, itemName: bundle.item.name, targetDate: expectedTargetDate,
    requestId, scheduledFor, context: notificationContext(bundle.item) });
  try {
    db.insert(reminders).values({ itemId, daysBefore: 0, isSnooze: true, notificationId: createdId }).run();
  } catch (error) {
    await enqueueNotificationCleanup([createdId]);
    await processNotificationCleanup();
    throw error;
  }
  return scheduledFor;
}
