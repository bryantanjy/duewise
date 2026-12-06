import { parseLocalDate } from './dates';
import { repeatLabel } from './recurrence';
import { COST_CURRENCIES, formatCost } from './subscription-cost';

export type ReminderNotificationContext = {
  categoryName?: string | null;
  costMinor?: number | null;
  costCurrency?: string | null;
  repeatType?: string;
  repeatInterval?: number;
};

export const reminderAccent = '#5B3FD9';

export function reminderNotificationBody(targetDate: string, daysBefore: number, context?: ReminderNotificationContext, snoozed = false) {
  const date = parseLocalDate(targetDate);
  const dateLabel = Number.isNaN(date.getTime()) ? targetDate : new Intl.DateTimeFormat(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }).format(date);
  const due = daysBefore === 0 ? 'Due today' : daysBefore < 0
    ? `${-daysBefore} ${daysBefore === -1 ? 'day' : 'days'} overdue`
    : `Due in ${daysBefore} ${daysBefore === 1 ? 'day' : 'days'}`;
  const currency = COST_CURRENCIES.find(code => code === context?.costCurrency);
  const amount = context?.costMinor;
  const cost = currency && amount != null && Number.isSafeInteger(amount) && amount >= 0 ? formatCost(amount, currency) : undefined;
  const repeat = context?.repeatType && context.repeatType !== 'none' ? repeatLabel(context.repeatType, context.repeatInterval) : undefined;
  const costLabel = cost && repeat && repeat !== 'Never' ? `${cost} (${repeat})` : cost;
  const category = context?.categoryName?.trim();
  if (snoozed) return [due, daysBefore === 0 && costLabel ? costLabel : dateLabel].join(' \u00b7 ');
  if (daysBefore === 0) return [category, costLabel ?? due].filter(Boolean).join(' \u00b7 ');
  return [costLabel ? undefined : category, dateLabel, costLabel].filter(Boolean).join(' \u00b7 ');
}

export function reminderDaysFrom(targetDate: string, scheduledFor: Date) {
  const [year, month, day] = targetDate.split('-').map(Number);
  const scheduledDay = Date.UTC(scheduledFor.getFullYear(), scheduledFor.getMonth(), scheduledFor.getDate());
  return (Date.UTC(year, month - 1, day) - scheduledDay) / 86_400_000;
}
