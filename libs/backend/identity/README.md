# identity

Contexte métier « identity » de l'API : compte et profil du joueur, sessions du site MJ.

- `GET /api/v1/me` : pseudo, tag et nom affiché (`Gandalf#4821`) du joueur connecté ; le profil est
  créé à la première visite.
- `GET /api/v1/auth/login` et `GET /api/v1/auth/callback` : connexion du MJ par Keycloak. Le navigateur ne
  reçoit qu'un cookie ; les jetons restent dans la base, chiffrés.
- Tests : `npx nx test identity` (les tests d'intégration démarrent PostgreSQL avec Testcontainers :
  Docker doit tourner).

Fonctionnement (couches, migrations, règle du tag) : voir
[docs/architecture/api.md](https://github.com/BielsaG/jdr-app/blob/main/docs/architecture/api.md) dans jdr-app.
