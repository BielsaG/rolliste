import { renderHook } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { darkColors, lightColors } from './colors';
import { useColors } from './use-colors';

describe('useColors', () => {
  it.each([
    ['clair', 'light', lightColors],
    ['sombre', 'dark', darkColors],
    ['sans préférence', null, darkColors],
  ] as const)(
    'suit le réglage du téléphone : %s',
    async (_, scheme, colors) => {
      jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(scheme);

      const { result } = await renderHook(() => useColors());

      expect(result.current).toBe(colors);
    },
  );
});
