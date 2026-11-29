import { Pressable, StyleSheet, Text, View } from 'react-native';

import Avatar from './Avatar';
import MessageTicks from './MessageTicks';
import UnreadBadge from './UnreadBadge';
import { colors, spacing, typography } from '../theme';
import { formatTime } from '../utils/formatTime';

// One row on the Chats screen:
// [avatar•]  Name                     14:05
//            ✓✓ last message…           (3)
export default function ChatListItem({ chat, myId, online, typing, onPress }) {
  const { contact, lastMessage, unreadCount } = chat;
  const isMine = lastMessage.senderId === myId;
  const hasUnread = unreadCount > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${contact.name}${hasUnread ? `, ${unreadCount} unread` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={contact.name} color={contact.avatarColor} online={online} />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={[typography.heading, styles.flex]} numberOfLines={1}>
            {contact.name}
          </Text>
          <Text style={[typography.caption, hasUnread && styles.timeUnread]}>
            {formatTime(lastMessage.createdAt)}
          </Text>
        </View>
        <View style={styles.line}>
          {typing ? (
            <Text style={[styles.preview, styles.typing]} numberOfLines={1}>
              typing…
            </Text>
          ) : (
            <View style={[styles.flex, styles.previewRow]}>
              {isMine && <MessageTicks message={lastMessage} />}
              <Text style={[styles.preview, hasUnread && styles.previewUnread]} numberOfLines={1}>
                {lastMessage.text}
              </Text>
            </View>
          )}
          <UnreadBadge count={unreadCount} />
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
    paddingVertical: 12,
    backgroundColor: colors.background,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  preview: {
    ...typography.caption,
    fontSize: 14,
    flexShrink: 1,
  },
  previewUnread: {
    color: colors.text,
    fontWeight: '600',
  },
  typing: {
    flex: 1,
    color: colors.accent,
    fontStyle: 'italic',
  },
  timeUnread: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
});
