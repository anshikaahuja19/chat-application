import { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Avatar from '../components/Avatar';
import ChatListItem from '../components/ChatListItem';
import ConnectionBanner from '../components/ConnectionBanner';
import SearchBar from '../components/SearchBar';
import { useChats } from '../context/ChatsContext';
import { useSession } from '../context/SessionContext';
import { colors, spacing, typography } from '../theme';

// Home screen: your conversations, newest first, with search.
export default function ChatsScreen({ navigation }) {
  const { user, logout } = useSession();
  const { chats, loading, error, refresh, contactStatus, isTyping } = useChats();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () =>
        user ? <Avatar name={user.name} color={user.avatarColor} size={30} /> : null,
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            logout();
            navigation.replace('Login');
          }}
        >
          <Text style={styles.headerAction}>Log out</Text>
        </Pressable>
      ),
    });
  }, [navigation, user, logout]);

  // Search by contact name or by the text of the last message.
  const visibleChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) => c.contact.name.toLowerCase().includes(q) || c.lastMessage.text.toLowerCase().includes(q),
    );
  }, [chats, query]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const openChat = (contact) => navigation.navigate('Chat', { contactId: contact.id, contact });

  const renderEmpty = () => {
    if (error) return <Text style={[styles.empty, styles.error]}>{error}</Text>;
    if (query) return <Text style={styles.empty}>No chats match “{query}”.</Text>;
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyEmoji}>🌻</Text>
        <Text style={typography.heading}>No chats yet</Text>
        <Text style={typography.caption}>Tap ✏️ to message one of your contacts.</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ConnectionBanner />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search chats" />

      {loading && chats.length === 0 && !error ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryDark} size="large" />
      ) : (
        <FlatList
          data={visibleChats}
          keyExtractor={(c) => String(c.id)}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primaryDark} />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={{ paddingBottom: 96 + insets.bottom }}
          renderItem={({ item }) => (
            <ChatListItem
              chat={item}
              myId={user?.id}
              online={contactStatus(item.contact).online}
              typing={isTyping(item.id)}
              onPress={() => openChat(item.contact)}
            />
          )}
        />
      )}

      {/* "New chat" floating button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New chat"
        onPress={() => navigation.navigate('Contacts')}
        style={({ pressed }) => [styles.fab, { bottom: spacing.lg + insets.bottom }, pressed && styles.fabPressed]}
      >
        <Text style={styles.fabIcon}>✏️</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loader: {
    marginTop: spacing.xl,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 48 + spacing.md, // line up with the text, not the avatar
  },
  empty: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  error: {
    color: colors.danger,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: spacing.xl * 2,
    gap: spacing.xs,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  headerAction: {
    fontWeight: '600',
    color: colors.accent,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  fabPressed: {
    backgroundColor: colors.primaryDark,
  },
  fabIcon: {
    fontSize: 24,
  },
});
