import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { createBaseStyles } from '@/theme/base.styles';
import { useColors } from '@/theme/use-colors';
import { loginButtonStyles } from './login-button.styles';
import { useLogin } from './use-login';

/** Bouton « Se connecter », avec son message d'erreur. */
export function LoginButton() {
  const baseStyles = createBaseStyles(useColors());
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
        style={[baseStyles.button, !isReady && loginButtonStyles.disabled]}
      >
        <Text style={baseStyles.buttonText}>Se connecter</Text>
      </Pressable>
      {hasError && (
        <Text accessibilityRole="alert" style={baseStyles.error}>
          La connexion a échoué. Réessayez.
        </Text>
      )}
    </>
  );
}
