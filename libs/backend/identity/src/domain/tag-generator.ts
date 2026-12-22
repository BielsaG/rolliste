import type { Tag } from './tag';

/** Tire les tags au hasard ; remplacé par une suite connue dans les tests. */
export abstract class TagGenerator {
  abstract next(): Tag;
}
