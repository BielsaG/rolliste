import { render, screen, userEvent } from '@testing-library/react-native';
import { logout } from '@/auth/logout/logout';
import { PartiesScreen } from './parties-screen';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));
jest.mock('@/auth/logout/logout', () => ({ logout: jest.fn() }));

describe('PartiesScreen', () => {
  it('affiche le titre « Mes parties »', async () => {
    await render(<PartiesScreen />);

    expect(
      screen.getByRole('header', { name: 'Mes parties' }),
    ).toBeOnTheScreen();
  });

  it("déconnecte le joueur et revient à l'accueil", async () => {
    await render(<PartiesScreen />);

    await userEvent.press(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    );

    expect(logout).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
