import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

// Coloured circle with a person's initials, plus an optional green
// "online" dot in the corner.
export default function Avatar({ name = '?', color = colors.primary, size = 48, online = false }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || '?';
  const dot = Math.max(10, size * 0.26);

  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
      </View>
      {online && (
        <View
          accessibilityLabel="online"
          style={[styles.dot, { width: dot, height: dot, borderRadius: dot / 2 }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.white,
    fontWeight: '700',
  },
  dot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.white,
  },
});
