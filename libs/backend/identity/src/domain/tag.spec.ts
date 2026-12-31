import { InvalidTagError } from './errors';
import { Tag } from './tag';

describe('Tag', () => {
  it.each([1000, 4821, 9999])('accepte %i', (value) => {
    expect(Tag.of(value).value).toBe(value);
  });

  it.each([999, 10000, 48.21, Number.NaN])('refuse %d', (value) => {
    expect(() => Tag.of(value)).toThrow(InvalidTagError);
  });
});
