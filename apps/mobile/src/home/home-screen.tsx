import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AuthButton } from '@/auth/login/auth-button';
import { useSession } from '@/auth/session/use-session';
import { createBaseStyles } from '@/theme/base.styles';
import { useColors } from '@/theme/use-colors';
import { createHomeStyles } from './home.styles';

/** Écran d'accueil provisoire. */
export function HomeScreen() {
  const colors = useColors();
  const baseStyles = createBaseStyles(colors);
  const styles = createHomeStyles(colors);
  const { session, retry } = useSession();

  if (session.status === 'connected') {
    return <Redirect href="/parties" />;
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={baseStyles.title}>
        Rolliste
      </Text>
      {session.status === 'loading' && (
        <ActivityIndicator
          accessibilityLabel="Chargement"
          color={colors.text}
        />
      )}
      {session.status === 'disconnected' && (
        <>
          <AuthButton
            label="Se connecter"
            mode="login"
            discovery={session.discovery}
          />
          <AuthButton
            label="Créer un compte"
            mode="register"
            discovery={session.discovery}
          />
        </>
      )}
      {session.status === 'unreachable' && (
        <>
          <Text accessibilityRole="alert" style={baseStyles.error}>
            Rolliste ne répond pas. Vérifiez votre connexion, puis réessayez.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={retry}
            style={baseStyles.button}
          >
            <Text style={baseStyles.buttonText}>Réessayer</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
