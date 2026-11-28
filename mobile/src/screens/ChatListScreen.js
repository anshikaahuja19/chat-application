import { useLayoutEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import ConnectionBanner from '../components/ConnectionBanner';
import RoomListItem from '../components/RoomListItem';
import { useUser } from '../context/UserContext';
import { useRooms } from '../hooks/useRooms';
import { colors, spacing, typography } from '../theme';

export default function ChatListScreen({ navigation }) {
  const { username, logout } = useUser();
  const { rooms, loading, refreshing, error, refresh } = useRooms();

  // "Log out" button in the header returns to the Welcome screen
  // (logging out also closes the server connection).
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            logout();
            navigation.replace('Welcome');
          }}
        >
          <Text style={styles.logout}>Log out</Text>
        </Pressable>
      ),
    });
  }, [navigation, logout]);

  return (
    <View style={styles.container}>
      <ConnectionBanner />
      {loading && rooms.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} size="large" />
        </View>
      ) : (
        <FlatList
          data={rooms}
          keyExtractor={(room) => room.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primaryDark} />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={typography.caption}>Hi {username || 'there'} 👋 Pick a room</Text>
              {!!error && <Text style={styles.error}>{error}</Text>}
            </View>
          }
          ListEmptyComponent={
            !error && <Text style={[typography.caption, styles.empty]}>No rooms available.</Text>
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <RoomListItem
              room={item}
              onPress={() => navigation.navigate('Chat', { roomId: item.id, roomName: item.name })}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  error: {
    color: '#D9534F',
    fontSize: 13,
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 44 + spacing.md, // line up with text, not avatar
  },
  logout: {
    fontWeight: '600',
    color: colors.accent,
  },
});
