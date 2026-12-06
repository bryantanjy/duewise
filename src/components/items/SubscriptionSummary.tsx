import SpringPressable from '@/components/ui/SpringPressable';
import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { Text } from 'react-native';
import { db } from '@/db';
import { items } from '@/db/schema';
import { useTheme } from '@/hooks/use-theme';
import { formatCost, recurringCosts } from '@/utils/subscription-cost';
import { useEasedNumber } from '@/hooks/use-eased-number';

const query = db.select({ costMinor: items.costMinor, costCurrency: items.costCurrency, repeatType: items.repeatType, repeatInterval: items.repeatInterval, archived: items.archived }).from(items).where(eq(items.archived, false));
export default function SubscriptionSummary() {
  const colors = useTheme();
  const { data, error, updatedAt } = useLiveQuery(query);
  const totals = recurringCosts(data);
  const summary = error ? 'Unavailable' : !updatedAt ? 'Loading...' : totals.length === 1
    ? `${formatCost(totals[0].monthly, totals[0].currency)} / mo`
    : totals.length > 1 ? 'View currencies' : 'No recurring costs';
  return <SpringPressable accessibilityRole="button" accessibilityLabel={`Monthly spend, ${summary}`}
    accessibilityHint="Opens the cost breakdown" onPress={() => router.push('/costs')}
    style={{ flex: 1, minHeight: 86, padding: 12, borderRadius: 16, backgroundColor: colors.surface, justifyContent: 'center',
      borderWidth: 1, borderColor: colors.cardBorder }}>
    <Text style={{ fontSize: 12, color: colors.textSecondary }}>Monthly spend</Text>
    {!error && updatedAt && totals.length === 1
      ? <MonthlyAmount key={totals[0].currency} amount={totals[0].monthly} currency={totals[0].currency} />
      : <Text style={{ marginTop: 7, color: colors.primary, fontWeight: '600' }}>{summary}</Text>}
  </SpringPressable>;
}

function MonthlyAmount({ amount, currency }: { amount: number; currency: string }) {
  const colors = useTheme();
  const visible = useEasedNumber(amount);
  return <Text style={{ marginTop: 7, color: colors.primary, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
    {`${formatCost(visible, currency)} / mo`}
  </Text>;
}
