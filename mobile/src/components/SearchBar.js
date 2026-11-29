import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';

// Rounded search field with a clear (✕) button.
export default function SearchBar({ value, onChangeText, placeholder = 'Search' }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.field}>
        <Text style={styles.icon}>🔍</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          returnKeyType="search"
        />
        {value.length > 0 && (
          <Pressable accessibilityLabel="Clear search" hitSlop={8} onPress={() => onChangeText('')}>
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    fontSize: 14,
  },
  input: {
    ...typography.body,
    flex: 1,
    paddingVertical: 0,
  },
  clear: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
});
