import { useHeaderHeight } from '@react-navigation/elements';
import { useLayoutEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import ChatHeader from '../components/ChatHeader';
import ConnectionBanner from '../components/ConnectionBanner';
import DaySeparator from '../components/DaySeparator';
import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import { useSession } from '../context/SessionContext';
import { useSocket } from '../context/SocketContext';
import { useChat } from '../hooks/useChat';
import { colors, spacing, typography } from '../theme';
import { formatDay, isSameDayAs } from '../utils/formatTime';

// Builds the list rows newest-first (the list is inverted), adding a
// "Today" / "Yesterday" pill above the first message of each day.
function buildRows(messages) {
  const rows = [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    rows.push({ type: 'message', key: `m${message.id}`, message });
    const older = messages[i - 1];
    if (!older || !isSameDayAs(older.createdAt, message.createdAt)) {
      rows.push({ type: 'day', key: `d${message.id}`, label: formatDay(message.createdAt) });
    }
  }
  return rows;
}

export default function ChatScreen({ navigation, route }) {
  const { contactId, contact } = route.params;
  const { user } = useSession();
  const { status } = useSocket();
  const headerHeight = useHeaderHeight();
  const { chat, messages, hasMore, loading, loadingOlder, error, loadOlder, sendMessage, sendTyping } =
    useChat(contactId);

  // Header shows the contact with a live "online / typing… / last seen" line.
  const headerContact = chat?.contact ?? contact;
  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => <ChatHeader contact={headerContact} conversationId={chat?.id} />,
    });
  }, [navigation, headerContact, chat?.id]);

  const rows = useMemo(() => buildRows(messages), [messages]);

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ConnectionBanner />
      {!!error && <Text style={styles.error}>{error}</Text>}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} size="large" />
        </View>
      ) : (
        <FlatList
          inverted
          data={rows}
          keyExtractor={(row) => row.key}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          // inverted: the "end" is the top, so this loads older messages
          onEndReached={hasMore ? loadOlder : undefined}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingOlder ? <ActivityIndicator style={styles.older} color={colors.primaryDark} /> : null
          }
          renderItem={({ item }) =>
            item.type === 'day' ? (
              <DaySeparator label={item.label} />
            ) : (
              <MessageBubble message={item.message} isOwn={item.message.senderId === user?.id} />
            )
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>👋</Text>
              <Text style={typography.caption}>Say hi to {headerContact.name.split(' ')[0]}!</Text>
            </View>
          }
        />
      )}

      <MessageInput
        onSend={sendMessage}
        onTypingChange={sendTyping}
        disabled={status !== 'connected' || !chat}
      />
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
  error: {
    color: colors.danger,
    fontSize: 13,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  listContent: {
    paddingVertical: spacing.sm,
    flexGrow: 1,
  },
  older: {
    marginVertical: spacing.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    // inverted list flips children; flip back so the text reads normally
    transform: [{ scaleY: -1 }],
  },
  emptyEmoji: {
    fontSize: 40,
  },
});
