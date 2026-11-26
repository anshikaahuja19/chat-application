import { useHeaderHeight } from '@react-navigation/elements';
import { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import MessageBubble from '../components/MessageBubble';
import MessageInput from '../components/MessageInput';
import { useUser } from '../context/UserContext';
import { mockMessages } from '../data/mockData';
import { colors, spacing, typography } from '../theme';

export default function ChatScreen({ route }) {
  const { roomId } = route.params ?? {};
  const { username } = useUser();
  const headerHeight = useHeaderHeight();

  // Messages stay local to this screen for now; the server takes over on Day 4.
  const [messages, setMessages] = useState(() => mockMessages[roomId] ?? []);

  const handleSend = useCallback(
    (text) => {
      const message = {
        id: `local-${Date.now()}`,
        roomId,
        user: username,
        text,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, message]);
    },
    [roomId, username],
  );

  // The list is inverted so the newest message sits at the bottom
  // and the view starts scrolled there.
  const reversed = [...messages].reverse();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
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
      <MessageInput onSend={handleSend} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
