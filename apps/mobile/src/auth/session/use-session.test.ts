import { act, renderHook, waitFor } from '@testing-library/react-native';
import { fetchDiscoveryAsync } from 'expo-auth-session';
import { getAccessToken } from './session';
import { useSession } from './use-session';

jest.mock('expo-auth-session', () => ({ fetchDiscoveryAsync: jest.fn() }));
jest.mock('./session', () => ({ getAccessToken: jest.fn() }));

const DISCOVERY = { tokenEndpoint: 'https://auth.rolliste.test/token' };
const NETWORK_ERROR = new TypeError('Network request failed');

describe('useSession', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('reconnaît un joueur connecté', async () => {
    jest.mocked(getAccessToken).mockResolvedValue('jeton-acces');

    const { result } = await renderHook(() => useSession());

    await waitFor(() =>
      expect(result.current.session).toEqual({ status: 'connected' }),
    );
  });

  it('donne les adresses de Keycloak à un joueur déconnecté', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest.mocked(fetchDiscoveryAsync).mockResolvedValue(DISCOVERY);

    const { result } = await renderHook(() => useSession());

    await waitFor(() =>
      expect(result.current.session).toEqual({
        status: 'disconnected',
        discovery: DISCOVERY,
      }),
    );
  });

  it('retrouve la session quand le réseau revient', async () => {
    jest
      .mocked(getAccessToken)
      .mockRejectedValueOnce(NETWORK_ERROR)
      .mockResolvedValueOnce('jeton-acces');
    const { result } = await renderHook(() => useSession());
    await waitFor(() =>
      expect(result.current.session.status).toBe('unreachable'),
    );

    await act(() => result.current.retry());

    expect(result.current.session.status).toBe('connected');
  });

  it('permet au joueur déconnecté de se connecter quand le réseau revient', async () => {
    jest.mocked(getAccessToken).mockResolvedValue(null);
    jest
      .mocked(fetchDiscoveryAsync)
      .mockRejectedValueOnce(NETWORK_ERROR)
      .mockResolvedValueOnce(DISCOVERY);
    const { result } = await renderHook(() => useSession());
    await waitFor(() =>
      expect(result.current.session.status).toBe('unreachable'),
    );

    await act(() => result.current.retry());

    expect(result.current.session.status).toBe('disconnected');
  });
});
