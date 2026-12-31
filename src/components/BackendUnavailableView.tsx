import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getApiBaseUrl } from '@/api/config';
import { Button } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function BackendUnavailableView({
  title = "Can't reach the server",
  message = "Folio couldn't connect to the publishing API. Make sure the backend server and database are running, then try again.",
  technicalDetails,
  retrying = false,
  onRetry,
}: {
  title?: string;
  message?: string;
  technicalDetails?: string | null;
  retrying?: boolean;
  onRetry: () => void;
}) {
  const theme = useTheme();
  const [showDetails, setShowDetails] = useState(false);
  const apiUrl = getApiBaseUrl();

  return (
    <View style={styles.container} testID="backend-unavailable">
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
          ]}>
          <Ionicons name="cloud-offline-outline" size={34} color={theme.danger} />
        </View>

        <View style={styles.copy}>
          <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>
            {title}
          </Text>
          <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text>
        </View>

        <View
          style={[
            styles.infoBox,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: theme.danger }]} />
            <Text style={[styles.statusLabel, { color: theme.danger }]}>Server offline</Text>
          </View>
          <Text
            selectable
            style={[styles.url, { color: theme.text, fontFamily: Fonts?.mono }]}>
            {apiUrl}
          </Text>
        </View>

        <View style={styles.actions}>
          <Button
            label={retrying ? 'Checking…' : 'Retry connection'}
            onPress={onRetry}
            loading={retrying}
            testID="backend-retry"
          />
        </View>

        {technicalDetails ? (
          <View style={styles.detailsWrap}>
            <Pressable
              onPress={() => setShowDetails((current) => !current)}
              style={styles.detailsToggle}>
              <Text style={[styles.detailsToggleText, { color: theme.textSecondary }]}>
                {showDetails ? 'Hide technical details' : 'Show technical details'}
              </Text>
              <Ionicons
                name={showDetails ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={theme.textSecondary}
              />
            </Pressable>
            {showDetails ? (
              <Text
                selectable
                style={[
                  styles.detailsText,
                  {
                    color: theme.textSecondary,
                    backgroundColor: theme.backgroundElement,
                    fontFamily: Fonts?.mono,
                  },
                ]}>
                {technicalDetails}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.three,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  infoBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    gap: Spacing.one,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  url: {
    fontSize: 13,
  },
  actions: {
    width: '100%',
    marginTop: Spacing.one,
  },
  detailsWrap: {
    width: '100%',
    alignItems: 'center',
    gap: Spacing.two,
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
  },
  detailsToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsText: {
    width: '100%',
    fontSize: 12,
    lineHeight: 18,
    padding: Spacing.two,
    borderRadius: Radius.sm,
  },
});
