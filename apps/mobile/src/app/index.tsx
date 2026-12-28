import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { LoginButton } from '@/auth/login-button';
import { useSession } from '@/auth/use-session';
import { createHomeStyles } from '@/styles/home.styles';
import { useColors } from '@/theme/use-colors';

/** Écran d'accueil provisoire. */
export default function HomeScreen() {
  const colors = useColors();
  const styles = createHomeStyles(colors);
  const { status, retry } = useSession();

  if (status === 'connected') {
    return <Redirect href="/parties" />;
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Rolliste
      </Text>
      {status === 'loading' && (
        <ActivityIndicator
          accessibilityLabel="Chargement"
          color={colors.text}
        />
      )}
      {status === 'disconnected' && <LoginButton />}
      {status === 'unreachable' && (
        <>
          <Text accessibilityRole="alert" style={styles.error}>
            Rolliste ne répond pas. Vérifiez votre connexion, puis réessayez.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={retry}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Réessayer</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
