import { StyleSheet } from 'react-native';
import type { Colors } from '@/theme/colors';
import { fontSizes, spacing } from '@/theme/sizes';

export function createPartiesStyles(colors: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.medium,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: fontSizes.title,
      fontWeight: '700',
      color: colors.text,
    },
  });
}
