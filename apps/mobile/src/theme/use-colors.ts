import { useColorScheme } from 'react-native';
import { type Colors, darkColors, lightColors } from './colors';

/** Suit le réglage du téléphone ; sombre sans préférence. */
export function useColors(): Colors {
  return useColorScheme() === 'light' ? lightColors : darkColors;
}
