import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';

// Small pill between messages from different days: "Today", "Yesterday"...
export default function DaySeparator({ label }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.pill}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  pill: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
});
