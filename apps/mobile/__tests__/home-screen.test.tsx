import { render, screen } from '@testing-library/react-native';
import HomeScreen from '@/app/index';

describe('HomeScreen', () => {
  it('affiche le nom « Rolliste »', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Rolliste' })).toBeOnTheScreen();
  });
});
