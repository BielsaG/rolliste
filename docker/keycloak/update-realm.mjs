// Applique realm-rolliste.json (réglages et textes) au Keycloak local : « npm run env:realm ».
// Les comptes sont conservés. Des clients, seules les adresses de retour sont mises à jour ; le profil
// utilisateur ne l'est pas.
import { readFile } from 'node:fs/promises';

const {
  KEYCLOAK_PORT = '8080',
  KEYCLOAK_ADMIN_USER,
  KEYCLOAK_ADMIN_PASSWORD,
} = process.env;
const KEYCLOAK_URL = `http://localhost:${KEYCLOAK_PORT}`;
const REALM_URL = `${KEYCLOAK_URL}/admin/realms/rolliste`;

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Keycloak a répondu ${response.status} pour ${url}`);
  }
  return response;
}

async function getAdminToken() {
  const response = await request(
    `${KEYCLOAK_URL}/realms/master/protocol/openid-connect/token`,
    {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: 'admin-cli',
        username: KEYCLOAK_ADMIN_USER,
        password: KEYCLOAK_ADMIN_PASSWORD,
      }),
    },
  );
  const { access_token: token } = await response.json();
  return token;
}

const file = new URL('realm-rolliste.json', import.meta.url);
const realm = JSON.parse(await readFile(file, 'utf8'));
const { localizationTexts, clients, ...settings } = realm;
// Ignorés par Keycloak lors d'une mise à jour : inutile de les envoyer.
delete settings.users;
delete settings.components;

const headers = {
  Authorization: `Bearer ${await getAdminToken()}`,
  'Content-Type': 'application/json',
};

await request(REALM_URL, {
  method: 'PUT',
  headers,
  body: JSON.stringify(settings),
});
for (const [locale, texts] of Object.entries(localizationTexts)) {
  await request(`${REALM_URL}/localization/${locale}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(texts),
  });
}

for (const { clientId, redirectUris } of clients) {
  if (!redirectUris) continue;
  const response = await request(
    `${REALM_URL}/clients?clientId=${encodeURIComponent(clientId)}`,
    { headers },
  );
  const [client] = await response.json();
  if (!client) {
    throw new Error(`Client « ${clientId} » absent du Keycloak local`);
  }
  await request(`${REALM_URL}/clients/${client.id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ ...client, redirectUris }),
  });
}

console.log('Realm « rolliste » mis à jour.');
