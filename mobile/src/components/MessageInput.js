import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing, typography } from '../theme';

const MAX_LENGTH = 1000;
const TYPING_IDLE_MS = 3000; // stop showing "typing…" after 3s without keystrokes

// Text field + send button pinned to the bottom of the chat screen.
// `onSend` may be async; if it throws, the text is kept so nothing is lost.
// `onTypingChange(true/false)` fires when you start / stop typing.
export default function MessageInput({ onSend, onTypingChange = () => {}, disabled = false }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const insets = useSafeAreaInsets();
  const canSend = text.trim().length > 0 && !sending && !disabled;

  const typingRef = useRef(false);
  const idleTimer = useRef(null);
  const onTypingRef = useRef(onTypingChange);
  onTypingRef.current = onTypingChange;

  const setTyping = (isTyping) => {
    clearTimeout(idleTimer.current);
    if (isTyping) idleTimer.current = setTimeout(() => setTyping(false), TYPING_IDLE_MS);
    if (typingRef.current === isTyping) return; // only send changes
    typingRef.current = isTyping;
    onTypingRef.current(isTyping);
  };

  // leaving the chat while typing: tell the other person we stopped
  useEffect(() => () => setTyping(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (value) => {
    setText(value);
    setTyping(value.trim().length > 0);
  };

  const handleSend = async () => {
    if (!canSend) return;
    setTyping(false);
    setSending(true);
    try {
      await onSend(text.trim());
      setText('');
    } catch (err) {
      Alert.alert('Message not sent', err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={handleChange}
        placeholder={disabled ? 'Waiting for connection…' : 'Type a message...'}
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={MAX_LENGTH}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send message"
        accessibilityState={{ disabled: !canSend, busy: sending }}
        disabled={!canSend}
        onPress={handleSend}
        style={({ pressed }) => [styles.send, pressed && styles.sendPressed, !canSend && styles.sendDisabled]}
      >
        {sending ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <Text style={styles.sendText}>Send</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    ...typography.body,
    flex: 1,
    maxHeight: 120,
    minHeight: 42,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  send: {
    height: 42,
    minWidth: 64,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendPressed: {
    backgroundColor: colors.primaryDark,
  },
  sendDisabled: {
    opacity: 0.4,
  },
  sendText: {
    fontWeight: '700',
    color: colors.text,
  },
});
