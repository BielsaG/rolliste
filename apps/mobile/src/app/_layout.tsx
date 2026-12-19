import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
// Valide la configuration dès le démarrage.
import '@/config/env';

export default function RootLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style="auto" />
    </>
  );
}
