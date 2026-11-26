import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

// Yellow circle with the first letter of a name.
export default function Avatar({ name = '?', size = 44 }) {
  const letter = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.letter, { fontSize: size * 0.42 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: colors.accent,
    fontWeight: '700',
  },
});
