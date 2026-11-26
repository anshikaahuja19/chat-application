import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';
import { formatClock } from '../utils/formatTime';

// A single chat bubble. Your own messages are yellow on the right;
// everyone else's are light yellow on the left with their name.
export default function MessageBubble({ message, isOwn }) {
  return (
    <View style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}>
      <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
        {!isOwn && <Text style={styles.author}>{message.user}</Text>}
        <Text style={typography.body}>{message.text}</Text>
        <Text style={styles.time}>{formatClock(message.createdAt)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  rowOwn: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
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
  author: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 2,
  },
  time: {
    ...typography.caption,
    fontSize: 11,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
});
