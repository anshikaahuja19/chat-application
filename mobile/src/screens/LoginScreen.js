import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import AuthLayout from '../components/AuthLayout';
import PrimaryButton from '../components/PrimaryButton';
import TextField from '../components/TextField';
import { useSession } from '../context/SessionContext';
import { colors, spacing } from '../theme';

// Log in with username + password. On success the navigator switches to
// the Chats screen by itself (see AppNavigator).
export default function LoginScreen({ navigation }) {
  const { login } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef(null);

  const canSubmit = username.trim().length > 0 && password.length > 0 && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="i-chat" subtitle="Welcome back! Log in to continue.">
      <TextField
        label="Username"
        value={username}
        onChangeText={(v) => {
          setUsername(v);
          setError('');
        }}
        placeholder="e.g. daisy"
        autoCapitalize="none"
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError('');
        }}
        placeholder="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />

      {!!error && <Text style={styles.error}>{error}</Text>}

      <PrimaryButton title={busy ? 'Logging in…' : 'Log in'} onPress={submit} disabled={!canSubmit} />

      <Pressable accessibilityRole="link" onPress={() => navigation.navigate('Signup')} style={styles.link}>
        <Text style={styles.linkText}>
          New here? <Text style={styles.linkStrong}>Create an account</Text>
        </Text>
      </Pressable>

      {__DEV__ && (
        <Text style={styles.demo}>Demo accounts: daisy, rowan, kai… · password sunflower123</Text>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: 14,
  },
  link: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  linkText: {
    color: colors.textMuted,
    fontSize: 15,
  },
  linkStrong: {
    color: colors.accent,
    fontWeight: '700',
  },
  demo: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
  },
});
