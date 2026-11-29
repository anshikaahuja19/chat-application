import { StyleSheet, Text } from 'react-native';

import { colors } from '../theme';

// Read receipts for messages YOU sent:
//   ✓   sent (saved on the server)
//   ✓✓  delivered to the other person's phone
//   ✓✓  in blue once they have read it
export function tickState(message) {
  if (message.readAt) return 'read';
  if (message.deliveredAt) return 'delivered';
  return 'sent';
}

export default function MessageTicks({ message, style }) {
  const state = tickState(message);
  return (
    <Text
      accessibilityLabel={state}
      style={[styles.ticks, state === 'read' && styles.read, style]}
    >
      {state === 'sent' ? '✓' : '✓✓'}
    </Text>
  );
}

const styles = StyleSheet.create({
  ticks: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: -3, // tuck the two ticks together
    paddingRight: 3,
  },
  read: {
    color: colors.tickRead,
  },
});
