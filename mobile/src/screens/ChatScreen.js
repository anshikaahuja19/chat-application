import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme';

// Day 1 placeholder. Message list + input bar arrive on Day 2.
export default function ChatScreen({ route }) {
  const { roomName } = route.params ?? {};

  return (
    <View style={styles.container}>
      <Text style={typography.heading}>Welcome to {roomName ?? 'the chat'} 🌻</Text>
      <Text style={[typography.caption, styles.note]}>Messages will appear here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  note: {
    marginTop: spacing.sm,
  },
});
