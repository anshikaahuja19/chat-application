import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useSocket } from '../context/SocketContext';
import { colors, spacing } from '../theme';

// Thin bar under the header that appears only when we're not connected.
export default function ConnectionBanner() {
  const { status, error } = useSocket();

  if (status === 'connected') return null;

  const isConnecting = status === 'connecting';
  const message = isConnecting ? 'Connecting to chat server…' : 'Disconnected from chat server';

  return (
    <View style={styles.banner} accessibilityRole="alert">
      <View style={styles.row}>
        {isConnecting && <ActivityIndicator size="small" color={colors.accent} />}
        <Text style={styles.title}>{message}</Text>
      </View>
      {!!error && <Text style={styles.detail}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  detail: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
