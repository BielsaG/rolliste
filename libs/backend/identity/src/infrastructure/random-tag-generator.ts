import { randomInt } from 'node:crypto';
import { Tag } from '../domain/tag';
import { TagGenerator } from '../domain/tag-generator';

export class RandomTagGenerator extends TagGenerator {
  next(): Tag {
    return Tag.of(randomInt(Tag.MIN, Tag.MAX + 1));
  }
}
