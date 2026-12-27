import { render, screen, userEvent } from '@testing-library/react-native';
import HomeScreen from '@/app/index';
import { useLogin } from '@/auth/use-login';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));
jest.mock('@/auth/use-login', () => ({ useLogin: jest.fn() }));

function mockLogin(login: () => Promise<boolean>, isReady = true) {
  jest.mocked(useLogin).mockReturnValue({ login, isReady });
}

async function pressLogin() {
  await render(<HomeScreen />);
  await userEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
}

describe('HomeScreen', () => {
  beforeEach(() => {
    mockReplace.mockClear();
  });

  it('affiche le nom « Rolliste »', async () => {
    mockLogin(async () => true);
    await render(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Rolliste' })).toBeOnTheScreen();
  });

  it('ouvre « Mes parties » après la connexion', async () => {
    mockLogin(async () => true);
    await pressLogin();

    expect(mockReplace).toHaveBeenCalledWith('/parties');
  });

  it("reste sur l'accueil sans message quand le joueur ferme la page de connexion", async () => {
    mockLogin(async () => false);
    await pressLogin();

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('affiche un message quand la connexion échoue', async () => {
    mockLogin(async () => {
      throw new Error('Keycloak ne répond pas');
    });
    await pressLogin();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La connexion a échoué. Réessayez.',
    );
  });

  it('désactive le bouton tant que la connexion n’est pas prête', async () => {
    mockLogin(async () => true, false);
    await render(<HomeScreen />);

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeDisabled();
  });
});
