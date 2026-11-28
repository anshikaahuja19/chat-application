import { useHeaderHeight } from '@react-navigation/elements';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import ConnectionBanner from '../components/ConnectionBanner';
import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import { useSocket } from '../context/SocketContext';
import { useUser } from '../context/UserContext';
import { useChatRoom } from '../hooks/useChatRoom';
import { colors, spacing, typography } from '../theme';

export default function ChatScreen({ route }) {
  const { roomId } = route.params ?? {};
  const { username } = useUser();
  const { status } = useSocket();
  const headerHeight = useHeaderHeight();
  const { messages, users, loading, error, sendMessage } = useChatRoom(roomId);

  // The list is inverted so the newest message sits at the bottom
  // and the view starts scrolled there.
  const reversed = useMemo(() => [...messages].reverse(), [messages]);

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ConnectionBanner />

      {users.length > 0 && (
        <Text style={styles.online} numberOfLines={1}>
          {users.length} online · {users.join(', ')}
        </Text>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} size="large" />
        </View>
      ) : (
        <FlatList
          inverted
          data={reversed}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <MessageBubble message={item} isOwn={item.user === username} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={typography.caption}>No messages yet. Say hello! 🌻</Text>
            </View>
          }
        />
      )}

      <MessageInput onSend={sendMessage} disabled={status !== 'connected'} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  online: {
    ...typography.caption,
    fontSize: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  error: {
    color: '#D9534F',
    fontSize: 13,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  listContent: {
    paddingVertical: spacing.sm,
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // inverted list flips children; flip back so text reads normally
    transform: [{ scaleY: -1 }],
  },
});
