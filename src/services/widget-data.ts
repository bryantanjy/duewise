import { openDatabaseAsync } from 'expo-sqlite';
import type { WidgetItem } from '@/utils/widget-model';

// A separate connection lets Android's headless task read reminders without
// mounting React, running migrations, or closing the app's live connection.
export async function readWidgetItems(): Promise<WidgetItem[]> {
  const connection = await openDatabaseAsync('life-reminder.db', { useNewConnection: true });
  try {
    const table = await connection.getFirstAsync("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'items'");
    if (!table) return [];
    const columns = await connection.getAllAsync<{ name: string }>('PRAGMA table_info(items)');
    const names = new Set(columns.map(column => column.name));
    const categoryTable = await connection.getFirstAsync("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'categories'");
    const hasCategories = Boolean(categoryTable) && names.has('category_id');
    const category = hasCategories ? ', categories.name AS categoryName' : '';
    const join = hasCategories ? ' LEFT JOIN categories ON categories.id = items.category_id' : '';
    const cost = names.has('cost_minor') && names.has('cost_currency') && names.has('repeat_type') && names.has('repeat_interval')
      ? ', items.cost_minor AS costMinor, items.cost_currency AS costCurrency, items.repeat_type AS repeatType, items.repeat_interval AS repeatInterval'
      : '';
    return await connection.getAllAsync<WidgetItem>(
      `SELECT items.id, items.name, items.target_date AS targetDate, items.archived${category}${cost} FROM items${join} WHERE items.archived = 0`,
    );
  } finally {
    await connection.closeAsync();
  }
}
