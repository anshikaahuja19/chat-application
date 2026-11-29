import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import ConnectionBanner from '../components/ConnectionBanner';
import ContactListItem from '../components/ContactListItem';
import SearchBar from '../components/SearchBar';
import { useChats } from '../context/ChatsContext';
import { useContacts } from '../hooks/useContacts';
import { colors, spacing, typography } from '../theme';

// "New chat": pick anyone from your contacts to start (or continue) a chat.
export default function ContactsScreen({ navigation }) {
  const { contacts, loading, error } = useContacts();
  const { contactStatus } = useChats();
  const [query, setQuery] = useState('');

  // Search by name or phone number (digits only, so "0104" finds "+1 555 0104").
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    const digits = q.replace(/\D/g, '');
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || (digits && c.phone.replace(/\D/g, '').includes(digits)),
    );
  }, [contacts, query]);

  return (
    <View style={styles.container}>
      <ConnectionBanner />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search name or number" />

      {loading && !error ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryDark} size="large" />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(c) => String(c.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            !query && contacts.length > 0 ? (
              <Text style={styles.sectionTitle}>Contacts on i-chat · {contacts.length}</Text>
            ) : null
          }
          ListEmptyComponent={
            <Text style={[styles.empty, error && styles.error]}>
              {error ?? (query ? `No contacts match “${query}”.` : 'No contacts yet.')}
            </Text>
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <ContactListItem
              contact={item}
              online={contactStatus(item).online}
              // replace: back from the chat returns to Chats, not this list
              onPress={() => navigation.replace('Chat', { contactId: item.id, contact: item })}
            />
          )}
        />
      )}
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
  sectionTitle: {
    ...typography.caption,
    fontWeight: '600',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 44 + spacing.md,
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
});
