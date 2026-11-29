import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

// Round count of unread messages. Hidden when there are none.
export default function UnreadBadge({ count }) {
  if (!count) return null;
  return (
    <View style={styles.badge} accessibilityLabel={`${count} unread`}>
      <Text style={styles.text}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
