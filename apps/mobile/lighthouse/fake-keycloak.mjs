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

createServer((request, response) => {
  const isDiscovery =
    request.url === '/realms/rolliste/.well-known/openid-configuration';
  response.writeHead(isDiscovery ? 200 : 404, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Content-Type': 'application/json',
  });
  response.end(JSON.stringify(isDiscovery ? configuration : {}));
  if (isDiscovery && request.method === 'GET') {
    console.log('Configuration envoyée');
  }
}).listen(PORT);
