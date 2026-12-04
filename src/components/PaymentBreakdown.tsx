import { StyleSheet, Text, View } from 'react-native';
import { cents, decimal, lkr } from '../lib/money';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, type } from '../theme/tokens';

export function PaymentBreakdown({ payments }: { payments: Record<string, string> }) {
  const { colors } = useTheme();
  const rows = Object.entries(payments)
    .map(([method, amount]) => ({ method, amount: cents(amount) }))
    .filter((payment) => payment.amount > 0n)
    .sort((left, right) => left.amount === right.amount ? left.method.localeCompare(right.method) : left.amount > right.amount ? -1 : 1);
  const total = rows.reduce((sum, payment) => sum + payment.amount, 0n);

  if (!rows.length) {
    return <Text style={[type.caption, { color: colors.textMuted }]}>No confirmed payments recorded for this period.</Text>;
  }

  return (
    <View accessibilityLabel="Collected payments by method" style={styles.list}>
      {rows.map(({ method, amount }) => {
        const percentage = Number((amount * 10000n) / total) / 100;
        const methodLabel = method.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
        return (
          <View key={method} style={styles.row}>
            <View style={styles.labels}>
              <Text style={[type.caption, styles.method, { color: colors.text }]}>{methodLabel}</Text>
              <Text style={[type.caption, { color: colors.textMuted }]}>{lkr(decimal(amount))} · {percentage.toFixed(0)}%</Text>
            </View>
            <View
              accessible
              accessibilityLabel={`${methodLabel}: ${percentage.toFixed(0)} percent of collected payments`}
              style={[styles.track, { backgroundColor: colors.primarySoft }]}
            >
              <View style={[styles.bar, { width: `${percentage}%`, backgroundColor: colors.primary }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { gap: spacing.xs },
  labels: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  method: { flex: 1 },
  track: { borderRadius: radius.pill, height: 8, overflow: 'hidden' },
  bar: { borderRadius: radius.pill, height: '100%' },
});
