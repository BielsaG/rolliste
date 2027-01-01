const TIMEOUT_MS = 10_000;

export interface KeycloakClientOptions {
  /** Adresse du realm. */
  readonly issuerUrl: string;
  readonly clientId: string;
  readonly clientSecret: string;
}

/** Renouvelle et révoque les jetons gardés avec les sessions du site MJ. */
export class KeycloakTokenClient {
  constructor(private readonly options: KeycloakClientOptions) {}

  /**
   * Échange un jeton de renouvellement contre un nouveau ; l'ancien ne peut plus servir.
   *
   * @returns `null` si Keycloak refuse : compte désactivé, ou session fermée ou expirée.
   * @throws Error si Keycloak est injoignable ou répond autre chose.
   */
  async refresh(refreshToken: string): Promise<string | null> {
    const response = await this.post('token', {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
    const body: unknown = await response.json();
    if (response.status === 400 && read(body, 'error') === 'invalid_grant') {
      return null;
    }
    const renewed = read(body, 'refresh_token');
    if (!response.ok || renewed === undefined) {
      throw new Error(`Renouvellement impossible : réponse ${response.status}`);
    }
    return renewed;
  }

  /**
   * Révoque le jeton, ce qui ferme aussi la session Keycloak.
   *
   * @throws Error si Keycloak est injoignable ou refuse.
   */
  async revoke(refreshToken: string): Promise<void> {
    const response = await this.post('revoke', {
      token: refreshToken,
      token_type_hint: 'refresh_token',
    });
    if (!response.ok) {
      throw new Error(`Révocation impossible : réponse ${response.status}`);
    }
  }

  private post(
    endpoint: 'token' | 'revoke',
    form: Record<string, string>,
  ): Promise<Response> {
    const { issuerUrl, clientId, clientSecret } = this.options;
    return fetch(`${issuerUrl}/protocol/openid-connect/${endpoint}`, {
      method: 'POST',
      body: new URLSearchParams({
        ...form,
        client_id: clientId,
        client_secret: clientSecret,
      }),
      // Une redirection enverrait le secret ailleurs.
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
}

function read(body: unknown, key: string): string | undefined {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  const value: unknown = Reflect.get(body, key);
  return typeof value === 'string' ? value : undefined;
}
