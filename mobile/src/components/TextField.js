import { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme';

// Labelled text input used on the login and sign-up forms.
const TextField = forwardRef(function TextField({ label, hint, style, ...inputProps }, ref) {
  return (
    <View style={[styles.wrap, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        style={styles.input}
        placeholderTextColor={colors.textMuted}
        autoCorrect={false}
        {...inputProps}
      />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
});

export default TextField;

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
  input: {
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
