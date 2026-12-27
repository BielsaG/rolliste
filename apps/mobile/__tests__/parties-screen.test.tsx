import { render, screen } from '@testing-library/react-native';
import PartiesScreen from '@/app/parties';

describe('PartiesScreen', () => {
  it('affiche le titre « Mes parties »', async () => {
    await render(<PartiesScreen />);

    expect(
      screen.getByRole('header', { name: 'Mes parties' }),
    ).toBeOnTheScreen();
  });
});
