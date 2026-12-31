import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { logout } from '@/auth/logout/logout';
import { createBaseStyles } from '@/theme/base.styles';
import { useColors } from '@/theme/use-colors';
import { createPartiesStyles } from './parties.styles';

/** Écran « Mes parties », provisoire et vide. */
export function PartiesScreen() {
  const colors = useColors();
  const baseStyles = createBaseStyles(colors);
  const styles = createPartiesStyles(colors);
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace('/');
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={baseStyles.title}>
        Mes parties
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={handleLogout}
        style={baseStyles.button}
      >
        <Text style={baseStyles.buttonText}>Se déconnecter</Text>
      </Pressable>
    </View>
  );
}
