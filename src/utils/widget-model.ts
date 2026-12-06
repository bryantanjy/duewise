import { categoryDateTint } from './category-tints';
import { COST_CURRENCIES, formatCost, recurringCosts } from './subscription-cost';

export const HOME_WIDGET_NAME = 'DuewiseUpcoming';
export type WidgetItem = {
  id: number; name: string; targetDate: string; archived: boolean | number;
  categoryName?: string | null; costMinor?: number | null; costCurrency?: string | null;
  repeatType?: string; repeatInterval?: number;
};
export type WidgetRow = {
  id: number; name: string; date: string; status: string; url: string;
  month: string; day: string; overdue: boolean; lightTint: string; darkTint: string;
};
export type WidgetModel = {
  rows: WidgetRow[];
  overdueCount: number;
  upcomingCount: number;
  updatedLabel: string;
  monthlySpend: string;
};

export function widgetDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return widgetDateKey(date) === value;
}

export function buildWidgetModel(items: readonly WidgetItem[], now = new Date()): WidgetModel {
  const today = widgetDateKey(now);
  const active = items.filter((item) => !item.archived && Number.isSafeInteger(item.id) && item.id > 0 && validDate(item.targetDate));
  const upcomingCount = active.filter(item => item.targetDate >= today).length;
  const totals = recurringCosts(active.map(item => ({
    archived: false,
    costMinor: Number.isSafeInteger(item.costMinor) && item.costMinor! >= 0 ? item.costMinor! : null,
    costCurrency: COST_CURRENCIES.some(code => code === item.costCurrency) ? item.costCurrency! : null,
    repeatType: item.repeatType ?? 'none',
    repeatInterval: item.repeatInterval ?? 1,
  })));
  const todayNumber = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    rows: active.sort((a, b) => a.targetDate.localeCompare(b.targetDate) || a.id - b.id).slice(0, 5).map((item) => {
      const [year, month, day] = item.targetDate.split('-').map(Number);
      const days = Math.round((Date.UTC(year, month - 1, day) - todayNumber) / 86400000);
      const date = new Date(year, month - 1, day);
      return { id: item.id, name: item.name, url: `lifereminder://item/${item.id}`,
        date: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date),
        month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date).toUpperCase(),
        day: String(day).padStart(2, '0'), overdue: days < 0,
        lightTint: days < 0 ? '#FDECEC' : categoryDateTint(item.categoryName, false),
        darkTint: days < 0 ? '#45262C' : categoryDateTint(item.categoryName, true),
        status: days < 0 ? `${-days}d overdue` : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days` };
    }),
    overdueCount: active.length - upcomingCount,
    upcomingCount,
    updatedLabel: new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(now),
    monthlySpend: totals.length === 1 ? `${formatCost(totals[0].monthly, totals[0].currency)}/mo`
      : totals.length > 1 ? 'Multiple currencies' : 'No recurring costs',
  };
}

export function buildWidgetTimeline(items: readonly WidgetItem[], now = new Date()) {
  return Array.from({ length: 32 }, (_, index) => {
    const date = index === 0 ? new Date(now) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + index);
    return { date, props: buildWidgetModel(items, date) };
  });
}
