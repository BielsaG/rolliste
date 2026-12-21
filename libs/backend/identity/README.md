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

- `GET /me` : pseudo du joueur connecté.
- `presentation/authenticated-player.ts` : joueur identifié par son jeton Keycloak, vérifié par
  l'API (`apps/api/src/auth`) avant d'arriver ici.

Tests : `npx nx test identity`.
