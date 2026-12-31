import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useHealth } from '@/hooks/useHealth';
import { useTheme } from '@/hooks/use-theme';

export function HealthBadge({ compact = false }: { compact?: boolean }) {
  const theme = useTheme();
  const { health, loading, refresh } = useHealth();
  const healthy = health?.status === 'ok' && health.database === 'up';
  const label = loading
    ? 'Checking API…'
    : healthy
      ? 'API healthy · DB up'
      : 'API or database unavailable';

  return (
    <Pressable
      testID="health-badge"
      onPress={() => void refresh()}
      style={[
        styles.badge,
        {
          backgroundColor: healthy ? theme.successSoft : theme.dangerSoft,
          borderColor: healthy ? theme.success : theme.danger,
        },
      ]}>
      <View
        style={[
          styles.dot,
          { backgroundColor: loading ? theme.warning : healthy ? theme.success : theme.danger },
        ]}
      />
      <Text style={{ color: theme.text, fontSize: compact ? 12 : 13, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function HealthCard() {
  const theme = useTheme();
  const { health, loading, refresh } = useHealth();
  const healthy = health?.status === 'ok' && health.database === 'up';

  return (
    <View
      testID="health-card"
      style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text style={[styles.heading, { color: theme.text }]}>Health check</Text>
      <Text style={{ color: theme.textSecondary }}>
        {loading
          ? 'Contacting GET /health…'
          : `Status: ${health?.status ?? 'unknown'} · Database: ${health?.database ?? 'unknown'}`}
      </Text>
      <Pressable testID="health-refresh" onPress={() => void refresh()}>
        <Text style={{ color: theme.accent, fontWeight: '700' }}>
          {healthy ? 'Refresh status' : 'Retry health check'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  heading: {
    fontSize: 18,
    fontWeight: '700',
  },
});
