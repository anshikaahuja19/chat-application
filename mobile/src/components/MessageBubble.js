import { StyleSheet, Text, View } from 'react-native';

import MessageTicks from './MessageTicks';
import { colors, radius, spacing, typography } from '../theme';
import { formatClock } from '../utils/formatTime';

// A single chat bubble. Yours: yellow on the right, with ✓ / ✓✓ ticks.
// Theirs: light yellow on the left.
export default function MessageBubble({ message, isOwn }) {
  return (
    <View style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}>
      <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
        <Text style={typography.body}>{message.text}</Text>
        <View style={styles.meta}>
          <Text style={styles.time}>{formatClock(message.createdAt)}</Text>
          {isOwn && <MessageTicks message={message} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: 2,
    paddingHorizontal: spacing.md,
  },
  rowOwn: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingTop: spacing.sm,
    paddingBottom: 6,
    borderRadius: radius.md,
  },
  bubbleOwn: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: spacing.xs,
  },
  bubbleOther: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderBottomLeftRadius: spacing.xs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
