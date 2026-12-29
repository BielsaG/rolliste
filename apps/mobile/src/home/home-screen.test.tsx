import { render, screen, userEvent } from '@testing-library/react-native';
import { useLogin } from '@/auth/login/use-login';
import { type SessionStatus, useSession } from '@/auth/session/use-session';
import { HomeScreen } from './home-screen';

const mockReplace = jest.fn();
const mockRedirect = jest.fn();
const mockRetry = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
}));
jest.mock('@/auth/login/use-login', () => ({ useLogin: jest.fn() }));
jest.mock('@/auth/session/use-session', () => ({ useSession: jest.fn() }));

function mockSession(status: SessionStatus) {
  jest.mocked(useSession).mockReturnValue({ status, retry: mockRetry });
}

function mockLogin(login: () => Promise<boolean>, isReady = true) {
  jest.mocked(useLogin).mockReturnValue({ login, isReady });
}

async function pressLogin() {
  await render(<HomeScreen />);
  await userEvent.press(screen.getByRole('button', { name: 'Se connecter' }));
}

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession('disconnected');
  });

  it('affiche le nom « Rolliste »', async () => {
    mockLogin(async () => true);
    await render(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Rolliste' })).toBeOnTheScreen();
  });

  it('ouvre directement « Mes parties » quand la session est conservée', async () => {
    mockSession('connected');
    await render(<HomeScreen />);

    expect(mockRedirect).toHaveBeenCalledWith('/parties');
  });

  it('attend la vérification de la session avant de proposer la connexion', async () => {
    mockSession('loading');
    await render(<HomeScreen />);

    expect(screen.getByLabelText('Chargement')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('affiche un message quand Rolliste est injoignable', async () => {
    mockSession('unreachable');
    await render(<HomeScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Rolliste ne répond pas. Vérifiez votre connexion, puis réessayez.',
    );
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull();
  });

  it('relance la vérification avec « Réessayer »', async () => {
    mockSession('unreachable');
    await render(<HomeScreen />);

    await userEvent.press(screen.getByRole('button', { name: 'Réessayer' }));

    expect(mockRetry).toHaveBeenCalled();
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
