import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import * as authApi from '@/api/auth';
import { getErrorMessage } from '@/api/errors';
import type { SessionInfo } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { HealthCard } from '@/components/HealthBadge';
import { Badge, Button, Card, EmptyState, Field, LoadingBlock, Screen } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction, notify } from '@/utils/confirm';
import { formatDate, formatDateTime } from '@/utils/format';
import { validateChangePassword } from '@/utils/validation';

export default function ProfileScreen() {
  const theme = useTheme();
  const { user, isAuthenticated, isLoading, logout, logoutAll, refreshProfile } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const loadSessions = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      await refreshProfile();
      const next = await authApi.listSessions();
      setSessions(next);
      setSessionsError(null);
    } catch (err) {
      setSessionsError(getErrorMessage(err, 'Could not load sessions'));
    } finally {
      setRefreshing(false);
    }
  }, [isAuthenticated, refreshProfile]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void refreshProfile()
      .then(() => authApi.listSessions())
      .then((next) => {
        if (!cancelled) {
          setSessions(next);
          setSessionsError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setSessionsError(getErrorMessage(err, 'Could not load sessions'));
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, refreshProfile]);

  const onChangePassword = async () => {
    const errors = validateChangePassword({ currentPassword, newPassword, confirmNewPassword });
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSavingPassword(true);
    try {
      const result = await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      notify('Password updated', `${result.revokedSessions} other session(s) were revoked.`);
      await loadSessions();
    } catch (err) {
      notify('Could not change password', getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const onRevoke = async (session: SessionInfo) => {
    const confirmed = await confirmAction(
      session.isCurrent ? 'Revoke current session?' : 'Revoke session?',
      session.isCurrent
        ? 'This device will be signed out.'
        : 'That device will need to sign in again.',
      'Revoke',
    );
    if (!confirmed) return;
    try {
      await authApi.revokeSession(session.familyId);
      if (session.isCurrent) {
        await logout();
        return;
      }
      await loadSessions();
    } catch (err) {
      notify('Could not revoke session', getErrorMessage(err));
    }
  };

  const onLogout = async () => {
    const confirmed = await confirmAction('Sign out?', 'You can keep browsing public stories.', 'Sign out');
    if (!confirmed) return;
    await logout();
  };

  const onLogoutAll = async () => {
    const confirmed = await confirmAction(
      'Sign out of all devices?',
      'Every refresh session for this account will be revoked.',
      'Sign out all',
    );
    if (!confirmed) return;
    try {
      const revoked = await logoutAll();
      notify('Signed out everywhere', `${revoked} session(s) revoked.`);
    } catch (err) {
      notify('Could not sign out everywhere', getErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <Screen>
        <LoadingBlock />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        testID="profile-screen"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadSessions();
            }}
          />
        }>
        <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>Profile</Text>
        <HealthCard />

        {!isAuthenticated || !user ? (
          <Card>
            <EmptyState
              icon="person-outline"
              title="You are browsing as a guest"
              message="Sign in to write stories, comment, like, bookmark, and manage sessions."
            />
            <Button label="Sign in" onPress={() => router.push('/login')} testID="profile-login" />
            <Button
              label="Create account"
              variant="secondary"
              onPress={() => router.push('/signup')}
              testID="profile-signup"
            />
          </Card>
        ) : (
          <>
            <Card>
              <Text style={{ color: theme.textSecondary }}>Signed in as</Text>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '700' }}>{user.email}</Text>
              <Text style={{ color: theme.textSecondary }}>Joined {formatDate(user.createdAt)}</Text>
              <Button label="Write a story" onPress={() => router.push('/editor/new')} />
            </Card>

            <Card>
              <Text style={[styles.section, { color: theme.text }]}>Change password</Text>
              <Field
                label="Current password"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
                error={passwordErrors.currentPassword}
              />
              <Field
                label="New password"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                error={passwordErrors.newPassword}
              />
              <Field
                label="Confirm new password"
                value={confirmNewPassword}
                onChangeText={setConfirmNewPassword}
                secureTextEntry
                error={passwordErrors.confirmNewPassword}
              />
              <Button
                label="Update password"
                onPress={() => void onChangePassword()}
                loading={savingPassword}
                testID="change-password"
              />
            </Card>

            <Card>
              <Text style={[styles.section, { color: theme.text }]}>Active sessions</Text>
              {sessionsError ? <Text style={{ color: theme.danger }}>{sessionsError}</Text> : null}
              {sessions.length === 0 ? (
                <Text style={{ color: theme.textSecondary }}>No active sessions found.</Text>
              ) : (
                sessions.map((session) => (
                  <View
                    key={session.id}
                    testID={`session-${session.familyId}`}
                    style={[styles.session, { borderColor: theme.border }]}>
                    <View style={styles.sessionHeader}>
                      <Text style={{ color: theme.text, fontWeight: '700' }}>
                        Session {session.familyId.slice(0, 8)}
                      </Text>
                      {session.isCurrent ? <Badge label="Current" tone="success" /> : null}
                    </View>
                    <Text style={{ color: theme.textSecondary }}>
                      Started {formatDateTime(session.createdAt)}
                    </Text>
                    <Text style={{ color: theme.textSecondary }}>
                      Expires {formatDateTime(session.expiresAt)}
                    </Text>
                    <Button
                      label="Revoke"
                      variant="danger"
                      onPress={() => void onRevoke(session)}
                    />
                  </View>
                ))
              )}
            </Card>

            <Button label="Sign out" variant="secondary" onPress={() => void onLogout()} testID="logout" />
            <Button
              label="Sign out all devices"
              variant="danger"
              onPress={() => void onLogoutAll()}
              testID="logout-all"
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  title: { fontSize: 32, fontWeight: '700' },
  section: { fontSize: 18, fontWeight: '700' },
  session: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
    gap: Spacing.one,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
