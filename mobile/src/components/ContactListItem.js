import { Pressable, StyleSheet, Text, View } from 'react-native';

import Avatar from './Avatar';
import { colors, spacing, typography } from '../theme';

// One row on the New chat screen: avatar, name, their "about" line.
export default function ContactListItem({ contact, online, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Message ${contact.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={contact.name} color={contact.avatarColor} size={44} online={online} />
      <View style={styles.body}>
        <Text style={typography.heading} numberOfLines={1}>
          {contact.name}
        </Text>
        <Text style={typography.caption} numberOfLines={1}>
          {contact.about}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.background,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  body: {
    flex: 1,
    gap: 2,
  },
});
