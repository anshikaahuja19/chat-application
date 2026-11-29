import { DefaultTheme } from '@react-navigation/native';

// Central white + yellow theme. Import from here instead of hard-coding colors.
export const colors = {
  background: '#FFFFFF',
  surface: '#FFFBEA', // very light yellow for cards / incoming bubbles
  primary: '#FFC93C', // sunflower yellow
  primaryDark: '#F2A900',
  accent: '#6B3E1E', // sunflower-center brown, used sparingly
  text: '#2B2B2B',
  textMuted: '#8A8A8A',
  border: '#F3E6B5',
  white: '#FFFFFF',
  tickRead: '#3D85C6', // blue ✓✓ once a message has been read
  online: '#4CAF50', // green "online" dot
  danger: '#D9534F', // errors
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 16,
  pill: 999,
};

export const typography = {
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  heading: { fontSize: 18, fontWeight: '600', color: colors.text },
  body: { fontSize: 16, color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
};

// Theme object for React Navigation (headers, backgrounds).
// Spreads DefaultTheme so required fields like `fonts` stay present.
export const navigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.primary,
    text: colors.text,
    border: colors.border,
    notification: colors.primaryDark,
  },
};
