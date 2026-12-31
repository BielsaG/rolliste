import { RandomTagGenerator } from './random-tag-generator';

describe('RandomTagGenerator', () => {
  it('tire des tags de 4 chiffres', () => {
    const generator = new RandomTagGenerator();

    for (let draw = 0; draw < 100; draw++) {
      const { value } = generator.next();
      expect(value).toBeGreaterThanOrEqual(1000);
      expect(value).toBeLessThanOrEqual(9999);
    }
  });
});
