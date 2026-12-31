import { Link, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { getErrorMessage } from '@/api/errors';
import { useAuth } from '@/auth/AuthProvider';
import { Button, Field, Screen } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { validateSignup } from '@/utils/validation';

export default function SignupScreen() {
  const theme = useTheme();
  const { signup } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const nextErrors = validateSignup({ email, password, confirmPassword });
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;
    setLoading(true);
    try {
      await signup(email.trim(), password, confirmPassword);
      router.replace('/');
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} testID="signup-screen">
          <Text style={[styles.title, { color: theme.text, fontFamily: Fonts?.serif }]}>Join Folio</Text>
          <Text style={{ color: theme.textSecondary }}>
            Create an account to publish Markdown stories with covers, tags, and comments.
          </Text>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email}
            testID="signup-email"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={errors.password}
            testID="signup-password"
          />
          <Field
            label="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            error={errors.confirmPassword}
            testID="signup-confirm"
          />
          {formError ? <Text style={{ color: theme.danger }}>{formError}</Text> : null}
          <Button
            label="Create account"
            onPress={() => void submit()}
            loading={loading}
            testID="signup-submit"
          />
          <Link href="/login" style={{ color: theme.accent, fontWeight: '700' }}>
            Already have an account? Sign in
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  title: { fontSize: 32, fontWeight: '700' },
});
