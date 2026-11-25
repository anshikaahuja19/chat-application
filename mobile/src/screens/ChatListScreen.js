import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';

// Day 1 placeholder: one hard-coded room to prove stack navigation works.
// The real room list (FlatList + mock data) arrives on Day 2.
export default function ChatListScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={() => navigation.navigate('Chat', { roomId: 'general', roomName: 'General' })}
      >
        <Text style={typography.heading}># General</Text>
        <Text style={typography.caption}>Tap to open the chat room</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  row: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  rowPressed: {
    backgroundColor: colors.primary,
  },
});
