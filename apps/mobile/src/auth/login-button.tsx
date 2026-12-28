import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { createHomeStyles } from '@/styles/home.styles';
import { useColors } from '@/theme/use-colors';
import { useLogin } from './use-login';

/** Bouton « Se connecter », avec son message d'erreur. */
export function LoginButton() {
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
    <>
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
    </>
  );
}
