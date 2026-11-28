import { Pressable, StyleSheet, Text, View } from 'react-native';

import Avatar from './Avatar';
import { colors, spacing, typography } from '../theme';
import { formatTime } from '../utils/formatTime';

// One row in the chat list: avatar, room name, last message preview,
// time of the last message and how many people are in the room.
export default function RoomListItem({ room, onPress }) {
  const { lastMessage, onlineCount = 0 } = room;
  const preview = lastMessage ? `${lastMessage.user}: ${lastMessage.text}` : room.description;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={room.name} />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={[typography.heading, styles.flex]} numberOfLines={1}>
            {room.name}
          </Text>
          {lastMessage && <Text style={typography.caption}>{formatTime(lastMessage.createdAt)}</Text>}
        </View>
        <View style={styles.line}>
          <Text style={[typography.caption, styles.flex]} numberOfLines={1}>
            {preview}
          </Text>
          {onlineCount > 0 && <Text style={styles.online}>{onlineCount} online</Text>}
        </View>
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
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  online: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
});
