import { render, screen } from '@testing-library/react-native';
import { PartiesScreen } from './parties-screen';

describe('PartiesScreen', () => {
  it('affiche le titre « Mes parties »', async () => {
    await render(<PartiesScreen />);

    expect(
      screen.getByRole('header', { name: 'Mes parties' }),
    ).toBeOnTheScreen();
  });
});
