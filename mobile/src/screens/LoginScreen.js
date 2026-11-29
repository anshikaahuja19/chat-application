import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Avatar from '../components/Avatar';
import PrimaryButton from '../components/PrimaryButton';
import { useSession } from '../context/SessionContext';
import { fetchUsers } from '../services/api';
import { colors, spacing, typography } from '../theme';

// Pick one of the dummy contacts from the database to chat as.
export default function LoginScreen({ navigation }) {
  const { login } = useSession();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await fetchUsers());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const choose = (user) => {
    login(user);
    // replace (not navigate) so "back" from Chats doesn't return here
    navigation.replace('Chats');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Image source={require('../../assets/splash-icon.png')} style={styles.logo} />
        <Text style={typography.title}>i-chat</Text>
        <Text style={[typography.caption, styles.subtitle]}>Who are you today? Pick a contact to chat as.</Text>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primaryDark} size="large" />
      ) : error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={typography.caption}>Is the server running? (cd server && npm run dev)</Text>
          <PrimaryButton title="Try again" onPress={load} style={styles.retry} />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => String(u.id)}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Log in as ${item.name}`}
              onPress={() => choose(item)}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <Avatar name={item.name} color={item.avatarColor} size={44} />
              <View style={styles.rowText}>
                <Text style={typography.heading}>{item.name}</Text>
                <Text style={typography.caption} numberOfLines={1}>
                  {item.about}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: spacing.sm,
  },
  subtitle: {
    marginTop: spacing.xs,
  },
  loader: {
    marginTop: spacing.xl,
  },
  errorBox: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  errorText: {
    color: colors.danger,
    fontWeight: '600',
  },
  retry: {
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  chevron: {
    fontSize: 24,
    color: colors.textMuted,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 44 + spacing.md,
  },
});
