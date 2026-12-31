import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { EmptyState, LoadingBlock, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';

export function AuthGate({
  children,
  title = 'Sign in required',
  message = 'Create an account or sign in to use this part of Folio.',
}: {
  children: ReactNode;
  title?: string;
  message?: string;
}) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Screen>
        <LoadingBlock />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return (
      <Screen>
        <View style={{ padding: Spacing.four, gap: Spacing.three }}>
          <EmptyState
            icon="lock-closed-outline"
            title={title}
            message={message}
            actionLabel="Sign in"
            onAction={() => router.push('/login')}
          />
        </View>
      </Screen>
    );
  }

  return <>{children}</>;
}
