import { Text, View } from 'react-native';
import { createBaseStyles } from '@/theme/base.styles';
import { useColors } from '@/theme/use-colors';
import { createPartiesStyles } from './parties.styles';

/** Écran « Mes parties », provisoire et vide. */
export function PartiesScreen() {
  const colors = useColors();
  const baseStyles = createBaseStyles(colors);
  const styles = createPartiesStyles(colors);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={baseStyles.title}>
        Mes parties
      </Text>
    </View>
  );
}
