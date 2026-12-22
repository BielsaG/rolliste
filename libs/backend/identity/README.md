# identity

Contexte métier « identity » de l'API : compte et profil du joueur.

## Organisation

Chaque module métier de `libs/backend/` suit la même structure (architecture hexagonale) :

| Dossier                  | Contenu                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `domain/`                | entités, value objects, ports ; aucun import de framework       |
| `application/`           | cas d'usage ; ne dépend que de `domain/`                        |
| `infrastructure/`        | adaptateurs : repositories Kysely, migrations, clients externes |
| `presentation/http/`     | contrôleurs REST                                                |
| `presentation/http/dto/` | formats des requêtes et des réponses (OpenAPI)                  |

Les dépendances pointent vers l'intérieur : `presentation` et `infrastructure` → `application` →
`domain`. Un dossier n'est créé que lorsqu'il reçoit un premier fichier.

## Contenu actuel

- `GET /me` : pseudo, tag et nom affiché (`Gandalf#4821`) du joueur connecté. Le profil local est
  créé à la première visite.
- **Tag**, comme un BattleTag : 4 chiffres (1000 à 9999) tirés au hasard, uniques pour un même
  pseudo sans tenir compte des majuscules. Un nouveau tag est tiré quand le pseudo change, sauf si
  seules les majuscules changent. Après 20 tirages déjà pris, l'API répond 409.
- Table `identity.profile` : migrations dans `infrastructure/persistence/migrations/`, à
  déclarer dans `identity-migrations.ts` ; types des tables écrits à la main dans `types.ts` ;
  connexion Kysely dans `database.ts`.
- `presentation/authenticated-player.ts` : joueur identifié par son jeton Keycloak, vérifié par
  l'API (`apps/api/src/auth`) avant d'arriver ici.
- L'API fournit les connexions PostgreSQL : `IdentityModule.registerAsync({ … pool })`.

Tests : `npx nx test identity` (les tests d'intégration démarrent PostgreSQL avec Testcontainers :
Docker doit tourner).
