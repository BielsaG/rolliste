import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLogin } from '@/auth/use-login';
import { createHomeStyles } from '@/styles/home.styles';
import { useColors } from '@/theme/use-colors';

/** Écran d'accueil provisoire. */
export default function HomeScreen() {
  const styles = createHomeStyles(useColors());
  const router = useRouter();
  const { login, isReady } = useLogin();
  const [hasError, setHasError] = useState(false);

  async function handleLogin() {
    setHasError(false);
    try {
      const isConnected = await login();
      if (isConnected) {
        router.replace('/parties');
      }
    } catch {
      setHasError(true);
    }
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Rolliste
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={!isReady}
        onPress={handleLogin}
        style={[styles.button, !isReady && styles.buttonDisabled]}
      >
        <Text style={styles.buttonText}>Se connecter</Text>
      </Pressable>
      {hasError && (
        <Text accessibilityRole="alert" style={styles.error}>
          La connexion a échoué. Réessayez.
        </Text>
      )}
    </View>
  );
}
