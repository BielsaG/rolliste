import { type Kysely, type Selectable, sql } from 'kysely';
import { DatabaseError } from 'pg';
import { TagTakenError } from '../../domain/errors';
import { Profile } from '../../domain/profile';
import {
  type NewProfile,
  ProfileRepository,
} from '../../domain/profile.repository';
import { Tag } from '../../domain/tag';
import type { IdentityDatabase, ProfileTable } from './types';

const UNIQUE_VIOLATION = '23505';
const PSEUDO_TAG_INDEX = 'profile_pseudo_tag_key';
const COLUMNS = ['id', 'keycloakId', 'pseudo', 'tag'] as const;

type ProfileRow = Pick<Selectable<ProfileTable>, (typeof COLUMNS)[number]>;

export class KyselyProfileRepository extends ProfileRepository {
  constructor(private readonly db: Kysely<IdentityDatabase>) {
    super();
  }

  async findByKeycloakId(keycloakId: string): Promise<Profile | undefined> {
    const row = await this.db
      .selectFrom('profile')
      .select(COLUMNS)
      .where('keycloakId', '=', keycloakId)
      .executeTakeFirst();
    return row && toProfile(row);
  }

  async create({
    keycloakId,
    pseudo,
    tag,
  }: NewProfile): Promise<Profile | undefined> {
    const row = await rejectTakenTag(
      this.db
        .insertInto('profile')
        .values({ keycloakId, pseudo, tag: tag.value })
        .onConflict((oc) => oc.column('keycloakId').doNothing())
        .returning(COLUMNS)
        .executeTakeFirst(),
    );
    return row && toProfile(row);
  }

  async rename(id: string, pseudo: string, tag: Tag): Promise<Profile> {
    const row = await rejectTakenTag(
      this.db
        .updateTable('profile')
        .set({ pseudo, tag: tag.value, updatedAt: sql<Date>`now()` })
        .where('id', '=', id)
        .returning(COLUMNS)
        .executeTakeFirstOrThrow(),
    );
    return toProfile(row);
  }
}

async function rejectTakenTag<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof DatabaseError &&
      error.code === UNIQUE_VIOLATION &&
      error.constraint === PSEUDO_TAG_INDEX
    ) {
      throw new TagTakenError();
    }
    throw error;
  }
}

function toProfile(row: ProfileRow): Profile {
  return new Profile({ ...row, tag: Tag.of(row.tag) });
}
