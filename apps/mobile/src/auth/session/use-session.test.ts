import { act, renderHook, waitFor } from '@testing-library/react-native';
import { getAccessToken } from './session';
import { useSession } from './use-session';

jest.mock('./session', () => ({ getAccessToken: jest.fn() }));

describe('useSession', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it.each([
    ['connected', 'jeton-acces'],
    ['disconnected', null],
  ])('renvoie « %s » quand le jeton vaut %s', async (status, accessToken) => {
    jest.mocked(getAccessToken).mockResolvedValue(accessToken);

    const { result } = await renderHook(() => useSession());

    await waitFor(() => expect(result.current.status).toBe(status));
  });

  it('retrouve la session quand le réseau revient', async () => {
    jest
      .mocked(getAccessToken)
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce('jeton-acces');
    const { result } = await renderHook(() => useSession());
    await waitFor(() => expect(result.current.status).toBe('unreachable'));

    await act(() => result.current.retry());

    expect(result.current.status).toBe('connected');
  });
});
