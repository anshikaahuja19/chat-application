import { StyleSheet, Text, View } from 'react-native';

import Avatar from './Avatar';
import { useChats } from '../context/ChatsContext';
import { colors } from '../theme';
import { formatLastSeen } from '../utils/formatTime';

// Title area of the chat screen: avatar, name and a live status line
// ("typing…", "online" or "last seen today at 14:05").
export default function ChatHeader({ contact, conversationId }) {
  const { contactStatus, isTyping } = useChats();
  const { online, lastSeenAt } = contactStatus(contact);
  const typing = conversationId != null && isTyping(conversationId);

  const subtitle = typing ? 'typing…' : online ? 'online' : formatLastSeen(lastSeenAt);

  return (
    <View style={styles.row}>
      <Avatar name={contact.name} color={contact.avatarColor} size={34} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {contact.name}
        </Text>
        <Text style={[styles.subtitle, (typing || online) && styles.subtitleLive]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 240,
  },
  text: {
    flexShrink: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.accent,
    opacity: 0.75,
  },
  subtitleLive: {
    opacity: 1,
    fontWeight: '600',
  },
});
