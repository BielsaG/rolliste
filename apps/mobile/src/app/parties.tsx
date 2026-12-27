import { Text, View } from 'react-native';
import { createPartiesStyles } from '@/styles/parties.styles';
import { useColors } from '@/theme/use-colors';

/** Écran « Mes parties », provisoire et vide. */
export default function PartiesScreen() {
  const styles = createPartiesStyles(useColors());

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Mes parties
      </Text>
    </View>
  );
}
