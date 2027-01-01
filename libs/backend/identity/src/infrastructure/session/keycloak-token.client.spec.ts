import { KeycloakTokenClient } from './keycloak-token.client';

const REALM_URL = 'http://localhost:8080/realms/rolliste';

describe('KeycloakTokenClient', () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  const client = new KeycloakTokenClient({
    issuerUrl: REALM_URL,
    clientId: 'rolliste-web',
    clientSecret: 'secret',
  });

  beforeEach(() => {
    fetch.mockReset();
    vi.stubGlobal('fetch', fetch);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  const sentForm = () => {
    const [url, init] = fetch.mock.calls[0] ?? [];
    return {
      url,
      form: Object.fromEntries(init?.body as URLSearchParams),
    };
  };

  it('échange le jeton contre un nouveau', async () => {
    fetch.mockResolvedValue(Response.json({ refresh_token: 'nouveau' }));

    await expect(client.refresh('ancien')).resolves.toBe('nouveau');
    expect(sentForm()).toEqual({
      url: `${REALM_URL}/protocol/openid-connect/token`,
      form: {
        grant_type: 'refresh_token',
        refresh_token: 'ancien',
        client_id: 'rolliste-web',
        client_secret: 'secret',
      },
    });
  });

  it('indique un refus de Keycloak', async () => {
    fetch.mockResolvedValue(
      Response.json({ error: 'invalid_grant' }, { status: 400 }),
    );

    await expect(client.refresh('ancien')).resolves.toBeNull();
  });

  it.each([
    [
      'un mauvais secret',
      Response.json({ error: 'unauthorized_client' }, { status: 401 }),
    ],
    ['une panne', Response.json({}, { status: 503 })],
    ['une réponse sans jeton', Response.json({})],
    ['une réponse vide de sens', Response.json(null)],
  ])('ne confond pas %s avec un refus', async (_, response) => {
    fetch.mockResolvedValue(response);

    await expect(client.refresh('ancien')).rejects.toThrow(
      'Renouvellement impossible',
    );
  });

  it('signale Keycloak injoignable', async () => {
    fetch.mockRejectedValue(new TypeError('fetch failed'));

    await expect(client.refresh('ancien')).rejects.toThrow('fetch failed');
    await expect(client.revoke('ancien')).rejects.toThrow('fetch failed');
  });

  it('révoque le jeton', async () => {
    fetch.mockResolvedValue(new Response());

    await expect(client.revoke('jeton')).resolves.toBeUndefined();
    expect(sentForm()).toMatchObject({
      url: `${REALM_URL}/protocol/openid-connect/revoke`,
      form: { token: 'jeton', token_type_hint: 'refresh_token' },
    });
  });

  it('signale une révocation refusée', async () => {
    fetch.mockResolvedValue(new Response(null, { status: 401 }));

    await expect(client.revoke('jeton')).rejects.toThrow(
      'Révocation impossible',
    );
  });
});
