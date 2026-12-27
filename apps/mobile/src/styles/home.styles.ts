import { StyleSheet } from 'react-native';
import type { Colors } from '@/theme/colors';
import { fontSizes, spacing, TOUCH_HEIGHT } from '@/theme/sizes';

export function createHomeStyles(colors: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.medium,
      padding: spacing.medium,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: fontSizes.title,
      fontWeight: '700',
      color: colors.text,
    },
    button: {
      minHeight: TOUCH_HEIGHT,
      justifyContent: 'center',
      paddingHorizontal: spacing.large,
      borderWidth: 1,
      borderColor: colors.primaryBorder,
      backgroundColor: colors.primary,
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    buttonText: {
      fontSize: fontSizes.body,
      fontWeight: '700',
      color: colors.primaryText,
    },
    error: {
      fontSize: fontSizes.body,
      color: colors.error,
    },
  });
}
