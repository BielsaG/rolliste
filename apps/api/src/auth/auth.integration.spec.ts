import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect } from 'kysely';
import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import request from 'supertest';
import { configureApp } from '../app/configure-app';
import { runMigrations } from '../database/run-migrations';
import { API_AUDIENCE } from './keycloak-jwt.provider';

const REALM_PATH = '/realms/rolliste';
const KEY_ID = 'cle-de-test';

/** Remplace Keycloak : sert les clés publiques du realm, comme sa route `certs`. */
function startJwksServer(publicKey: KeyObject): Promise<Server> {
  const jwks = {
    keys: [
      {
        ...publicKey.export({ format: 'jwk' }),
        kid: KEY_ID,
        alg: 'RS256',
        use: 'sig',
      },
    ],
  };
  const server = createServer((req, res) => {
    if (req.url === `${REALM_PATH}/protocol/openid-connect/certs`) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(jwks));
      return;
    }
    res.writeHead(404).end();
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve(server)),
  );
}

function base64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function signToken(
  privateKey: KeyObject,
  claims: Record<string, unknown>,
): string {
  const content = `${base64url({ alg: 'RS256', typ: 'JWT', kid: KEY_ID })}.${base64url(claims)}`;
  const signature = sign('sha256', Buffer.from(content), privateKey).toString(
    'base64url',
  );
  return `${content}.${signature}`;
}

describe('Jeton de connexion et GET /api/v1/me', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  let container: StartedPostgreSqlContainer;
  let jwksServer: Server;
  let issuer: string;
  let app: INestApplication;

  const now = () => Math.floor(Date.now() / 1000);
  const validClaims = () => ({
    iss: issuer,
    aud: API_AUDIENCE,
    sub: 'id-keycloak-gandalf',
    pseudo: 'Gandalf',
    iat: now(),
    exp: now() + 300,
  });

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    const db = new Kysely<unknown>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
    await runMigrations(db);
    await db.destroy();
    jwksServer = await startJwksServer(publicKey);
    const { port } = jwksServer.address() as AddressInfo;
    issuer = `http://localhost:${port}${REALM_PATH}`;
    process.env['KEYCLOAK_ISSUER_URL'] = issuer;
    process.env['DATABASE_URL'] = container.getConnectionUri();
    process.env['NODE_ENV'] = 'test';
    // La configuration est validée à l'import du module racine.
    const { AppModule } = await import('../app/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await new Promise((resolve) => jwksServer?.close(resolve));
    await container?.stop();
  });

  const getMe = (token?: string) => {
    const call = request(app.getHttpServer()).get('/api/v1/me');
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  it('Cas passant – jeton valide', async () => {
    const response = await getMe(signToken(privateKey, validClaims()));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      pseudo: 'Gandalf',
      tag: expect.any(Number),
      displayName: `Gandalf#${response.body.tag}`,
    });
  });

  it('Cas non passant – sans jeton', async () => {
    const response = await getMe();

    expect(response.status).toBe(401);
  });

  it('Cas non passant – jeton expiré', async () => {
    const token = signToken(privateKey, {
      ...validClaims(),
      iat: now() - 3600,
      exp: now() - 600,
    });

    const response = await getMe(token);

    expect(response.status).toBe(401);
  });

  it('Cas non passant – jeton destiné à une autre application', async () => {
    const token = signToken(privateKey, {
      ...validClaims(),
      aud: 'autre-application',
    });

    const response = await getMe(token);

    expect(response.status).toBe(401);
  });

  it('refuse un jeton signé par une autre clé', async () => {
    const { privateKey: otherKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
    });

    const response = await getMe(signToken(otherKey, validClaims()));

    expect(response.status).toBe(401);
  });

  it('refuse un jeton sans pseudo', async () => {
    const claims: Record<string, unknown> = validClaims();
    delete claims['pseudo'];

    const response = await getMe(signToken(privateKey, claims));

    expect(response.status).toBe(401);
  });

  it('laisse la documentation OpenAPI accessible sans jeton et y décrit GET /me', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/docs-json',
    );

    expect(response.status).toBe(200);
    const me = response.body.paths['/api/v1/me'].get;
    expect(me.security).toEqual(
      expect.arrayContaining([{ bearer: [] }, { cookie: [] }]),
    );
    expect(me.responses['200'].content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/MeResponseDto',
    });
    expect(response.body.components.schemas.MeResponseDto.required).toEqual([
      'pseudo',
      'tag',
      'displayName',
    ]);
    expect(me.responses['409'].description).toBe(
      'Plus aucun tag libre pour ce pseudo.',
    );
  });
});
