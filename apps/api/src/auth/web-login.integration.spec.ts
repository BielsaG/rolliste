import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import { Pool } from 'pg';
import request from 'supertest';
import { configureApp } from '../app/configure-app';
import { runMigrations } from '../database/run-migrations';

const WEB_URL = 'http://localhost:5173';
const FAILURE_URL = `${WEB_URL}/?error=login`;
const SESSION = '__Host-Http-sid=';

interface PendingCode {
  readonly challenge: string;
  readonly nonce: string;
  readonly claims: Record<string, unknown>;
}

/** Réponses du faux Keycloak après la connexion. */
interface KeycloakAccount {
  state: 'active' | 'disabled' | 'down';
  readonly renewed: string[];
  readonly revoked: string[];
}

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
});

function signToken(claims: Record<string, unknown>): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const content = `${encode({ alg: 'RS256', kid: 'cle' })}.${encode(claims)}`;
  const signature = sign('sha256', Buffer.from(content), privateKey);
  return `${content}.${signature.toString('base64url')}`;
}

/** Remplace Keycloak : configuration, clés publiques et échange d'un code, renouvellement et révocation. */
function startKeycloak(
  codes: Map<string, PendingCode>,
  account: KeycloakAccount,
): Promise<Server> {
  const server = createServer(async (req, res) => {
    const { port } = server.address() as AddressInfo;
    const issuer = `http://localhost:${port}`;
    const reply = (body: object, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    switch (req.url) {
      case '/.well-known/openid-configuration':
        return reply({
          issuer,
          authorization_endpoint: `${issuer}/auth`,
          token_endpoint: `${issuer}/token`,
          jwks_uri: `${issuer}/certs`,
        });
      case '/certs':
        return reply({
          keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'cle' }],
        });
      case '/token':
      case '/protocol/openid-connect/token': {
        const form = new URLSearchParams(await text(req));
        if (form.get('grant_type') === 'refresh_token') {
          account.renewed.push(form.get('refresh_token') ?? '');
          if (account.state === 'active') {
            return reply({ refresh_token: 'jeton-renouvele' });
          }
          return account.state === 'disabled'
            ? reply({ error: 'invalid_grant' }, 400)
            : reply({}, 503);
        }
        const code = form.get('code') ?? '';
        const pending = codes.get(code);
        codes.delete(code);
        const challenge = createHash('sha256')
          .update(form.get('code_verifier') ?? '')
          .digest('base64url');
        if (pending?.challenge !== challenge) {
          return reply({ error: 'invalid_grant' }, 400);
        }
        const now = Math.floor(Date.now() / 1000);
        return reply({
          access_token: 'jeton-acces',
          refresh_token: 'jeton-refresh',
          id_token: signToken({
            iss: issuer,
            aud: 'rolliste-web',
            nonce: pending.nonce,
            iat: now,
            exp: now + 300,
            ...pending.claims,
          }),
          token_type: 'Bearer',
          expires_in: 300,
        });
      }
      case '/protocol/openid-connect/revoke':
        account.revoked.push(
          new URLSearchParams(await text(req)).get('token') ?? '',
        );
        return reply({});
      default:
        return reply({}, 404);
    }
  });
  return new Promise((resolve) =>
    server.listen(0, 'localhost', () => resolve(server)),
  );
}

describe('Connexion du site MJ', () => {
  const codes = new Map<string, PendingCode>();
  const account: KeycloakAccount = {
    state: 'active',
    renewed: [],
    revoked: [],
  };
  let container: StartedPostgreSqlContainer;
  let db: Kysely<unknown>;
  let keycloak: Server;
  let app: INestApplication;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:18').start();
    db = new Kysely<unknown>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString: container.getConnectionUri() }),
      }),
    });
    await runMigrations(db);
    keycloak = await startKeycloak(codes, account);
    const { port } = keycloak.address() as AddressInfo;
    process.env['KEYCLOAK_ISSUER_URL'] = `http://localhost:${port}`;
    process.env['DATABASE_URL'] = container.getConnectionUri();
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
    await db?.destroy();
    await new Promise((resolve) => keycloak?.close(resolve));
    await container?.stop();
  });

  const get = (path: string, cookie = '') =>
    request(app.getHttpServer()).get(`/api/v1${path}`).set('Cookie', cookie);

  const logOut = (cookie: string, headers: Record<string, string> = {}) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set({ Cookie: cookie, ...headers });

  const cookiesOf = (response: request.Response): string[] =>
    response.get('Set-Cookie') ?? [];

  const sessionCookieOf = (response: request.Response) =>
    cookiesOf(response).find((cookie) => cookie.startsWith(SESSION));

  const valueOf = (cookie = '') => cookie.split(';')[0] ?? '';

  /** Commence une connexion, puis prépare le retour de Keycloak. */
  async function startLogin(
    claims: Record<string, unknown> = { sub: 'kc-mj', pseudo: 'Merlin' },
  ) {
    const response = await get('/auth/login');
    const { searchParams } = new URL(response.headers['location'] ?? '');
    const state = searchParams.get('state') ?? '';
    codes.set(state, {
      challenge: searchParams.get('code_challenge') ?? '',
      nonce: searchParams.get('nonce') ?? '',
      claims,
    });
    return {
      searchParams,
      cookie: valueOf(cookiesOf(response)[0]),
      callback: `/auth/callback?code=${state}&state=${state}`,
    };
  }

  async function logIn() {
    const { callback, cookie } = await startLogin();
    return get(callback, cookie);
  }

  it('Cas passant – session web ouverte après la connexion', async () => {
    const response = await logIn();

    expect(response.status).toBe(302);
    expect(response.headers['location']).toBe(WEB_URL);
    const cookie = sessionCookieOf(response);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Strict/);

    const me = await get('/me', valueOf(cookie));
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ pseudo: 'Merlin' });
  });

  it('n’envoie aucun jeton au navigateur et n’en garde aucun en clair', async () => {
    const response = await logIn();

    expect(JSON.stringify(response.headers)).not.toContain('jeton-');
    const { rows } = await sql`select * from identity.session`.execute(db);
    expect(rows.length).toBeGreaterThan(0);
    const stored = JSON.stringify(rows);
    expect(stored).not.toContain('jeton-');
    expect(stored).not.toContain(
      valueOf(sessionCookieOf(response)).replace(SESSION, ''),
    );
  });

  it('demande à Keycloak un code protégé par PKCE, avec le retour vers l’API', async () => {
    const { searchParams } = await startLogin();

    expect(Object.fromEntries(searchParams)).toMatchObject({
      client_id: 'rolliste-web',
      response_type: 'code',
      scope: 'openid',
      code_challenge_method: 'S256',
      redirect_uri: 'http://localhost:3000/api/v1/auth/callback',
    });
    expect(searchParams.has('prompt')).toBe(false);
  });

  it('Cas passant – page d’inscription ouverte directement', async () => {
    const response = await get('/auth/login?mode=register');

    const { searchParams } = new URL(response.headers['location'] ?? '');
    expect(searchParams.get('prompt')).toBe('create');
  });

  it('refuse un mode inconnu', async () => {
    expect((await get('/auth/login?mode=autre')).status).toBe(400);
  });

  it('Cas non passant – appel sans cookie de session', async () => {
    expect((await get('/me')).status).toBe(401);
    expect((await get('/me', `${SESSION}${'a'.repeat(43)}`)).status).toBe(401);
  });

  it('indique qu’une session est ouverte, sans autre information', async () => {
    const cookie = valueOf(sessionCookieOf(await logIn()));

    const response = await get('/auth/session', cookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ connected: true });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it.each([
    ['sans cookie', ''],
    ['avec un cookie inconnu', `${SESSION}${'a'.repeat(43)}`],
  ])('répond 200 à un visiteur %s', async (_, cookie) => {
    const response = await get('/auth/session', cookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ connected: false });
  });

  it('Cas non passant – retour de connexion non demandé', async () => {
    const response = await get('/auth/callback?code=a&state=b');

    expect(response.headers['location']).toBe(FAILURE_URL);
    expect(sessionCookieOf(response)).toBeUndefined();
  });

  it('refuse un retour ouvert dans un autre navigateur', async () => {
    const { callback } = await startLogin();

    const response = await get(callback);

    expect(response.headers['location']).toBe(FAILURE_URL);
    expect(sessionCookieOf(response)).toBeUndefined();
  });

  it('refuse un retour déjà utilisé', async () => {
    const { callback, cookie } = await startLogin();
    await get(callback, cookie);

    const response = await get(callback, cookie);

    expect(response.headers['location']).toBe(FAILURE_URL);
    expect(sessionCookieOf(response)).toBeUndefined();
  });

  it('refuse un compte sans pseudo', async () => {
    const { callback, cookie } = await startLogin({ sub: 'kc-sans-pseudo' });

    const response = await get(callback, cookie);

    expect(response.headers['location']).toBe(FAILURE_URL);
    expect(sessionCookieOf(response)).toBeUndefined();
  });

  it('renvoie vers le site si la base échoue pendant le retour', async () => {
    const { callback, cookie } = await startLogin();
    await sql`alter table identity.session rename to session_absente`.execute(
      db,
    );
    try {
      const response = await get(callback, cookie);

      expect(response.headers['location']).toBe(FAILURE_URL);
      expect(sessionCookieOf(response)).toBeUndefined();
    } finally {
      await sql`alter table identity.session_absente rename to session`.execute(
        db,
      );
    }
  });

  describe('fin de session', () => {
    beforeEach(() => {
      account.state = 'active';
      account.renewed.length = 0;
      account.revoked.length = 0;
    });

    /** Ouvre une session dont le compte a été vérifié il y a plus de 15 minutes. */
    async function openStaleSession() {
      const cookie = valueOf(sessionCookieOf(await logIn()));
      await sql`update identity.session
        set checked_at = now() - interval '16 minutes'`.execute(db);
      return cookie;
    }

    it('Cas passant – session web fermée après la déconnexion', async () => {
      const cookie = valueOf(sessionCookieOf(await logIn()));

      const response = await logOut(cookie, {
        'Sec-Fetch-Site': 'same-origin',
      });

      expect(response.status).toBe(204);
      expect(sessionCookieOf(response)).toMatch(
        /Max-Age=0|Expires=Thu, 01 Jan/,
      );
      expect((await get('/me', cookie)).status).toBe(401);
      expect(account.revoked).toEqual(['jeton-refresh']);
    });

    it('accepte une déconnexion sans session ouverte', async () => {
      expect((await logOut('')).status).toBe(204);
      expect(account.revoked).toEqual([]);
    });

    it('Cas passant – compte toujours actif', async () => {
      const cookie = await openStaleSession();

      const responses = await Promise.all([
        get('/me', cookie),
        get('/me', cookie),
        get('/me', cookie),
      ]);

      expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
      expect(account.renewed).toEqual(['jeton-refresh']);
      await logOut(cookie);
      expect(account.revoked).toEqual(['jeton-renouvele']);
    });

    it('Cas passant – Keycloak injoignable pendant la vérification', async () => {
      const cookie = await openStaleSession();
      account.state = 'down';

      expect((await get('/me', cookie)).status).toBe(200);
      expect(account.renewed).toHaveLength(1);
    });

    it('Cas non passant – compte désactivé', async () => {
      const cookie = await openStaleSession();
      account.state = 'disabled';

      expect((await get('/me', cookie)).status).toBe(401);
      account.state = 'active';
      expect((await get('/me', cookie)).status).toBe(401);
    });

    it.each([
      ['Sec-Fetch-Site', 'cross-site'],
      ['Origin', 'https://autre-site.test'],
    ])(
      'Cas non passant – requête envoyée par un autre site (%s)',
      async (header, value) => {
        const cookie = valueOf(sessionCookieOf(await logIn()));

        expect((await logOut(cookie, { [header]: value })).status).toBe(403);
        expect((await get('/me', cookie)).status).toBe(200);
      },
    );
  });
});
