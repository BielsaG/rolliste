import { StyleSheet } from 'react-native';
import type { Colors } from './colors';
import { fontSizes, spacing, TOUCH_HEIGHT } from './sizes';

/** Styles généraux, partagés par plusieurs composants. */
export function createBaseStyles(colors: Colors) {
  return StyleSheet.create({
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
