// Faux Keycloak pour l'audit Lighthouse : sans lui, l'accueil affiche l'écran de panne.
import { createServer } from 'node:http';

const PORT = 8080;
const ISSUER = `http://localhost:${PORT}/realms/rolliste`;
const ENDPOINT = `${ISSUER}/protocol/openid-connect`;

const configuration = {
  issuer: ISSUER,
  authorization_endpoint: `${ENDPOINT}/auth`,
  token_endpoint: `${ENDPOINT}/token`,
  revocation_endpoint: `${ENDPOINT}/revoke`,
};

// Seule une page servie en local peut lire la réponse (le port de Lighthouse change à chaque audit).
const LOCAL_ORIGIN = /^http:\/\/localhost:\d+$/;

createServer((request, response) => {
  const origin = request.headers.origin ?? '';
  const isDiscovery =
    request.method === 'GET' &&
    request.url === '/realms/rolliste/.well-known/openid-configuration';

  if (!isDiscovery || !LOCAL_ORIGIN.test(origin)) {
    response.writeHead(isDiscovery ? 403 : 404).end();
    return;
  }

  response.writeHead(200, {
    'Access-Control-Allow-Origin': origin,
    'Content-Type': 'application/json',
    Vary: 'Origin',
  });
  response.end(JSON.stringify(configuration));
  console.log('Configuration envoyée');
}).listen(PORT, 'localhost');
