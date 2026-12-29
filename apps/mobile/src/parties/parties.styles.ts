import { StyleSheet } from 'react-native';
import type { Colors } from '@/theme/colors';
import { spacing } from '@/theme/sizes';

export function createPartiesStyles(colors: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.medium,
      backgroundColor: colors.background,
    },
  });
}
