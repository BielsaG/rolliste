# Rolliste

[![Barrière de qualité](https://sonarcloud.io/api/project_badges/measure?project=BielsaG_rolliste&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=BielsaG_rolliste)

Application compagnon pour les parties de jeu de rôle sur table, en présentiel, compatible avec
les règles de DRAGONS (5e). Le joueur utilise son **smartphone** (fiche de personnage, lancers de
dés, notifications) ; le meneur (MJ) pilote la table depuis un **ordinateur ou une tablette**.

**Principe n°1 : le MJ a toujours le dernier mot.** L'application calcule et propose ; le MJ
valide, maquille ou modifie.

> 🚧 Projet en développement (V1). Projet de certification RNCP39583 — Expert en développement
> logiciel.

## Applications

| Application   | Pour qui                            | Technologie         |
| ------------- | ----------------------------------- | ------------------- |
| `apps/mobile` | Joueur (APK Android et version web) | Expo (React Native) |
| `apps/web`    | Meneur (ordinateur, tablette)       | React + Vite        |
| `apps/api`    | Back-end                            | NestJS, PostgreSQL  |

## Prérequis

- **Node.js 26** (LTS), version indiquée dans [`.nvmrc`](.nvmrc). Avec nvm : `nvm install` puis
  `nvm use` à la racine du dépôt.
- **npm 11** ou plus (fourni avec Node.js 26).
- Git.

## Installation

```bash
git clone https://github.com/BielsaG/rolliste.git
cd rolliste
nvm use
npm install
```

## Environnement local

Les services nécessaires au développement (PostgreSQL 18 et Keycloak) tournent dans Docker.

**Prérequis** : Docker avec Docker Compose v2.

La configuration est rangée dans [`docker/compose.yaml`](docker/compose.yaml). La variable
`COMPOSE_FILE` du `.env` permet de lancer `docker compose` depuis la racine du dépôt.

```bash
cp .env.example .env   # une seule fois ; puis remplir SESSION_ENCRYPTION_KEY (openssl rand -base64 32)
npm run env:up         # démarre les services et attend qu'ils soient prêts
npm run env:down       # arrête les services (les données sont conservées)
npm run env:realm      # applique realm-rolliste.json au Keycloak local (les comptes sont conservés)
```

| Service    | Adresse                 | Accès                                               |
| ---------- | ----------------------- | --------------------------------------------------- |
| PostgreSQL | `localhost:5432`        | base `rolliste` (identifiants dans `.env`)          |
| Keycloak   | <http://localhost:8080> | console d'administration (identifiants dans `.env`) |

- Keycloak a sa propre base (conteneur `keycloak-db`), qui n'est pas exposée hors de Docker.
- Les données sont gardées dans les volumes Docker `rolliste_postgres-data` et
  `rolliste_keycloak-db-data`. Pour repartir de zéro : `docker compose down -v` (efface toutes
  les données locales).
- Les services n'écoutent que sur la machine locale (`127.0.0.1`).

### Keycloak : realm `rolliste`

Le realm est décrit dans [`docker/keycloak/realm-rolliste.json`](docker/keycloak/realm-rolliste.json)
et importé au **premier** démarrage. Compte de test : `joueur.test@rolliste.local` (mot de passe
dans `.env`).

Après une modification du fichier, le realm doit être réimporté : supprimer le realm `rolliste`
dans la console d'administration, puis `docker compose restart keycloak`.

## Lancer le projet

```bash
npm run dev   # démarre Docker (base, Keycloak), puis l'API et le site MJ
```

L'application joueur se lance à part, voir plus bas.

## API (`apps/api`)

API NestJS, point de composition du monolithe modulaire.

```bash
npm run env:up      # la base doit tourner
npm run db:migrate  # met la base à jour (à relancer après chaque nouvelle migration)
npx nx serve api    # compile, démarre et relance l'API à chaque modification
```

| Route                       | Rôle                                                                              |
| --------------------------- | --------------------------------------------------------------------------------- |
| `GET /api/v1/health`        | état de l'API et de PostgreSQL : 200 si tout répond, 503 sinon                    |
| `GET /api/v1/me`            | pseudo et tag du joueur ou du MJ connecté                                         |
| `GET /api/v1/auth/login`    | connexion du MJ par Keycloak ; `?mode=register` ouvre l'inscription               |
| `GET /api/v1/auth/session`  | indique si une session est ouverte, sans exiger de connexion                      |
| `POST /api/v1/auth/logout`  | déconnexion du MJ : ferme sa session et celle de Keycloak                         |
| `GET /api/v1/auth/callback` | retour de Keycloak : ouvre la session et renvoie vers le site                     |
| `/api/v1/docs`              | documentation OpenAPI interactive (JSON sur `/api/v1/docs-json`), hors production |

- **Configuration** : variables d'environnement, validées au démarrage (schéma Zod dans
  [`apps/api/src/config/env.ts`](apps/api/src/config/env.ts)). Une variable absente ou invalide
  arrête l'API avec un message qui la nomme. En local, Nx charge le `.env` de la racine.

  | Variable                     | Obligatoire | Défaut        |
  | ---------------------------- | ----------- | ------------- |
  | `DATABASE_URL`               | oui         | —             |
  | `KEYCLOAK_ISSUER_URL`        | oui         | —             |
  | `KEYCLOAK_WEB_CLIENT_SECRET` | oui         | —             |
  | `API_URL`                    | oui         | —             |
  | `WEB_URL`                    | oui         | —             |
  | `SESSION_ENCRYPTION_KEY`     | oui         | —             |
  | `API_PORT`                   | non         | `3000`        |
  | `NODE_ENV`                   | non         | `development` |

- **Authentification** : toutes les routes exigent un jeton Keycloak (`Authorization: Bearer …`, mobile)
  ou un cookie de session (site MJ), sauf `/api/v1/health`, `/api/v1/auth/*` et `/api/v1/docs` ; sinon
  l'API répond 401.
- **Modules métier** : dans `libs/backend/` ; `identity` porte la route `/api/v1/me`.
- **Tests** : `npx nx test api`. Les tests d'intégration démarrent un PostgreSQL jetable avec
  [Testcontainers](https://node.testcontainers.org/) : Docker doit tourner.

## Application joueur (`apps/mobile`)

Application Expo (React Native) avec Expo Router : Android, et version web de secours.

```bash
cp apps/mobile/.env.example apps/mobile/.env   # une seule fois
cd apps/mobile && npx expo start                # touche « w » : navigateur
npx nx test mobile                              # tests Jest (jest-expo)
```

- Expo se lance **directement** (pas par Nx), pour réagir au clavier. Il lit son propre
  `apps/mobile/.env`.
- **Adresses de l'API et de Keycloak** : `EXPO_PUBLIC_API_URL` et `EXPO_PUBLIC_KEYCLOAK_ISSUER_URL`,
  validées au démarrage.

### Sur un téléphone Android

L'application s'essaie avec un **APK de développement** au nom de Rolliste.

1. **Fabriquer l'APK** dans le cloud d'Expo (compte gratuit), puis l'installer depuis le lien obtenu.
   À refaire seulement quand une bibliothèque native est ajoutée :

   ```bash
   cd apps/mobile
   npx eas-cli login
   npx eas-cli build --platform android --profile development
   ```

2. **Relier le téléphone** en USB, avec le débogage USB activé et `adb` installé sur le PC
   (`sudo apt install adb`). À chaque branchement, donner au téléphone accès aux services du PC :

   ```bash
   adb reverse tcp:8081 tcp:8081   # Expo
   adb reverse tcp:8080 tcp:8080   # Keycloak
   adb reverse tcp:3000 tcp:3000   # API
   ```

3. Lancer `npx expo start` et ouvrir Rolliste sur le téléphone.

## Site MJ (`apps/web`)

React + Vite, avec TanStack Router (routes par fichiers dans `src/routes/`) et TanStack Query.

```bash
npx nx serve web   # http://localhost:5173 (démarre aussi l'API)
npx nx test web    # tests Vitest
```

- **Adresse de l'API** : la même que celle du site. Vite transmet les appels `/api` à l'API locale ;
  en production, le serveur web devra faire de même.
- `src/routeTree.gen.ts` est généré par TanStack Router : il est versionné, mais ne se modifie pas
  à la main.

## Vérifications

| Commande               | Rôle                                                            |
| ---------------------- | --------------------------------------------------------------- |
| `npm run lint`         | Analyse du code avec ESLint (le type `any` est interdit)        |
| `npm run format:check` | Vérification du formatage avec Prettier                         |
| `npm run format`       | Correction automatique du formatage                             |
| `npm run typecheck`    | Vérification des types TypeScript (mode strict) sur les projets |

## Intégration continue

Chaque PR et chaque push vers `main` ou une branche de sprint (`feat/SP-*`) déclenche
[`ci.yml`](.github/workflows/ci.yml) : secrets, qualité, build, tests, SonarQube et Lighthouse. Les
résultats s'affichent dans la PR ; une étape en échec bloque la fusion.

## Contribuer

Tickets `RL-XXX` sur le [kanban du projet](https://github.com/users/BielsaG/projects/4). Branches,
commits, PR, versions et règles de protection : voir la
[méthode de travail](https://github.com/BielsaG/jdr-app/blob/main/docs/agile/methode.md) (§6).

## Données de jeu

Les données de jeu utilisées pour le développement et les tests sont **inventées**. Aucun texte
des livres DRAGONS (Studio Agate) n'est présent dans ce dépôt.

## Licence

À définir.
