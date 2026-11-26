import { useLayoutEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import RoomListItem from '../components/RoomListItem';
import { useUser } from '../context/UserContext';
import { getLastMessage, mockRooms } from '../data/mockData';
import { colors, spacing, typography } from '../theme';

export default function ChatListScreen({ navigation }) {
  const { username, logout } = useUser();

  // "Log out" button in the header returns to the Welcome screen.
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
    <FlatList
      style={styles.list}
      data={mockRooms}
      keyExtractor={(room) => room.id}
      ListHeaderComponent={
        <Text style={[typography.caption, styles.greeting]}>Hi {username || 'there'} 👋 Pick a room</Text>
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => (
        <RoomListItem
          room={item}
          lastMessage={getLastMessage(item.id)}
          onPress={() => navigation.navigate('Chat', { roomId: item.id, roomName: item.name })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  greeting: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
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
