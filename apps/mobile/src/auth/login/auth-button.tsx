import type { DiscoveryDocument } from 'expo-auth-session';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { createBaseStyles } from '@/theme/base.styles';
import { useColors } from '@/theme/use-colors';
import { authButtonStyles } from './auth-button.styles';
import { type LoginMode, useLogin } from './use-login';

interface AuthButtonProps {
  label: string;
  mode: LoginMode;
  discovery: DiscoveryDocument;
}

const ERROR_MESSAGES: Record<LoginMode, string> = {
  login: 'La connexion a échoué. Réessayez.',
  register: "L'inscription a échoué. Réessayez.",
};

/** Bouton de connexion ou d'inscription, avec son message d'erreur. */
export function AuthButton({ label, mode, discovery }: AuthButtonProps) {
  const baseStyles = createBaseStyles(useColors());
  const router = useRouter();
  const { login, isReady } = useLogin(mode, discovery);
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
        style={[baseStyles.button, !isReady && authButtonStyles.disabled]}
      >
        <Text style={baseStyles.buttonText}>{label}</Text>
      </Pressable>
      {hasError && (
        <Text accessibilityRole="alert" style={baseStyles.error}>
          {ERROR_MESSAGES[mode]}
        </Text>
      )}
    </>
  );
}
