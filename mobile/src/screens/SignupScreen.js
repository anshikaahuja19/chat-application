import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import AuthLayout from '../components/AuthLayout';
import PrimaryButton from '../components/PrimaryButton';
import TextField from '../components/TextField';
import { useSession } from '../context/SessionContext';
import { colors, spacing } from '../theme';

// Same rules as the server, checked here first for instant feedback.
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const PASSWORD_MIN = 8;

function validate({ name, username, password, confirm }) {
  if (!name.trim()) return 'Please enter your name';
  if (!USERNAME_PATTERN.test(username.trim().toLowerCase())) {
    return 'Username must be 3-20 letters, numbers or underscores';
  }
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters`;
  if (password !== confirm) return "Passwords don't match";
  return null;
}

export default function SignupScreen({ navigation }) {
  const { signup } = useSession();
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refs = { username: useRef(null), password: useRef(null), confirm: useRef(null) };

  const set = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setError('');
  };

  const submit = async () => {
    if (busy) return;
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      await signup({ name: form.name.trim(), username: form.username.trim().toLowerCase(), password: form.password });
      // logged in: the navigator switches to Chats
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Pick a username your friends can find you by.">
      <TextField
        label="Your name"
        value={form.name}
        onChangeText={set('name')}
        placeholder="e.g. Sunny Day"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={40}
        returnKeyType="next"
        onSubmitEditing={() => refs.username.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={refs.username}
        label="Username"
        hint="3-20 characters: letters, numbers and _"
        value={form.username}
        onChangeText={(v) => set('username')(v.toLowerCase())}
        placeholder="e.g. sunny_day"
        autoCapitalize="none"
        autoComplete="username-new"
        textContentType="username"
        maxLength={20}
        returnKeyType="next"
        onSubmitEditing={() => refs.password.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={refs.password}
        label="Password"
        hint={`At least ${PASSWORD_MIN} characters`}
        value={form.password}
        onChangeText={set('password')}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => refs.confirm.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={refs.confirm}
        label="Confirm password"
        value={form.confirm}
        onChangeText={set('confirm')}
        secureTextEntry
        autoCapitalize="none"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />

      {!!error && <Text style={styles.error}>{error}</Text>}

      <PrimaryButton title={busy ? 'Creating account…' : 'Create account'} onPress={submit} disabled={busy} />

      <Pressable accessibilityRole="link" onPress={() => navigation.goBack()} style={styles.link}>
        <Text style={styles.linkText}>
          Already have an account? <Text style={styles.linkStrong}>Log in</Text>
        </Text>
      </Pressable>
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
});
