import { Pressable, StyleSheet, Text, View } from 'react-native';

import Avatar from './Avatar';
import { colors, spacing, typography } from '../theme';
import { formatTime } from '../utils/formatTime';

// One row in the chat list: avatar, room name, last message preview, time.
export default function RoomListItem({ room, lastMessage, onPress }) {
  const preview = lastMessage ? `${lastMessage.user}: ${lastMessage.text}` : room.description;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={room.name} />
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={typography.heading} numberOfLines={1}>
            {room.name}
          </Text>
          {lastMessage && <Text style={typography.caption}>{formatTime(lastMessage.createdAt)}</Text>}
        </View>
        <Text style={typography.caption} numberOfLines={1}>
          {preview}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    gap: spacing.xs,
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
