import { useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PrimaryButton from '../components/PrimaryButton';
import { useUser } from '../context/UserContext';
import { colors, radius, spacing, typography } from '../theme';

const MIN_LENGTH = 2;
const MAX_LENGTH = 20;

export default function WelcomeScreen({ navigation }) {
  const { login } = useUser();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleContinue = () => {
    const trimmed = name.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError(`Name must be at least ${MIN_LENGTH} characters`);
      return;
    }
    login(trimmed);
    Keyboard.dismiss();
    // replace (not navigate) so "back" from the chat list doesn't return here
    navigation.replace('ChatList');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior="padding"
        >
          <View style={styles.center}>
            <Image source={require('../../assets/splash-icon.png')} style={styles.logo} />
            <Text style={typography.title}>Sunflower Chat</Text>
            <Text style={[typography.caption, styles.subtitle]}>Simple, sunny conversations</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              style={[styles.input, error && styles.inputError]}
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (error) setError('');
              }}
              placeholder="e.g. Daisy"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={MAX_LENGTH}
              returnKeyType="go"
              onSubmitEditing={handleContinue}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <PrimaryButton
              title="Start chatting"
              onPress={handleContinue}
              disabled={name.trim().length === 0}
              style={styles.button}
            />
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
    marginBottom: spacing.lg,
  },
  subtitle: {
    marginTop: spacing.sm,
  },
  form: {
    gap: spacing.sm,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
  input: {
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  inputError: {
    borderColor: '#D9534F',
  },
  error: {
    color: '#D9534F',
    fontSize: 13,
  },
  button: {
    marginTop: spacing.sm,
  },
});
