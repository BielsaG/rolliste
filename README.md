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
cp .env.example .env   # une seule fois ; valeurs factices réservées au développement
npm run env:up         # démarre les services et attend qu'ils soient prêts
npm run env:down       # arrête les services (les données sont conservées)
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
et importé au **premier** démarrage. Il ne contient aucun secret : le secret du client web et le mot
de passe du compte de test viennent du `.env`.

| Élément           | Réglage                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Inscription       | e-mail (identifiant de connexion), pseudo (non unique), mot de passe                      |
| Mot de passe      | 12 caractères minimum, majuscule, minuscule, chiffre et caractère spécial (CNIL, 80 bits) |
| Force brute       | blocage temporaire après 5 échecs, jusqu'à 15 minutes                                     |
| `rolliste-mobile` | client public, code + PKCE (application joueur)                                           |
| `rolliste-web`    | client confidentiel, code + PKCE + secret (BFF de l'API pour le site MJ)                  |
| `rolliste-api`    | destinataire (audience) des jetons                                                        |
| Compte de test    | `joueur.test@rolliste.local` (mot de passe dans `.env`)                                   |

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

| Route                | Rôle                                                                              |
| -------------------- | --------------------------------------------------------------------------------- |
| `GET /api/v1/health` | état de l'API et de PostgreSQL : 200 si tout répond, 503 sinon                    |
| `GET /api/v1/me`     | pseudo et tag du joueur connecté (jeton obligatoire)                              |
| `/api/v1/docs`       | documentation OpenAPI interactive (JSON sur `/api/v1/docs-json`), hors production |

- **Configuration** : variables d'environnement, validées au démarrage (schéma Zod dans
  [`apps/api/src/config/env.ts`](apps/api/src/config/env.ts)). Une variable absente ou invalide
  arrête l'API avec un message qui la nomme. En local, Nx charge le `.env` de la racine.

  | Variable              | Obligatoire | Défaut        |
  | --------------------- | ----------- | ------------- |
  | `DATABASE_URL`        | oui         | —             |
  | `KEYCLOAK_ISSUER_URL` | oui         | —             |
  | `API_PORT`            | non         | `3000`        |
  | `NODE_ENV`            | non         | `development` |

- **Authentification** ([ADR 0014](https://github.com/BielsaG/jdr-app/blob/main/docs/adr/0014-validation-des-jetons.md)) :
  toutes les routes exigent un jeton Keycloak (`Authorization: Bearer …`), sauf `/api/v1/health`
  et `/api/v1/docs`. L'API vérifie la signature avec les clés publiques du realm, l'émetteur, le
  destinataire `rolliste-api` et l'expiration ; sinon elle répond 401. Une route publique est
  marquée `@Public()`.
- **Modules métier** : dans `libs/backend/` ; `identity` porte la route `/api/v1/me`.
- **Base de données** ([ADR 0013](https://github.com/BielsaG/jdr-app/blob/main/docs/adr/0013-acces-donnees-kysely.md)) :
  requêtes Kysely, un schéma PostgreSQL par module. Chaque module déclare ses migrations ;
  `npm run db:migrate` les applique toutes, sans démarrer l'API (point d'entrée
  [`apps/api/src/migrate.ts`](apps/api/src/migrate.ts)).
- **Tests** : `npx nx test api`. Les tests d'intégration démarrent un PostgreSQL jetable avec
  [Testcontainers](https://node.testcontainers.org/) : Docker doit tourner.

## Application joueur (`apps/mobile`)

Application Expo (React Native) avec Expo Router : Android, et version web de secours.

```bash
cp apps/mobile/.env.example apps/mobile/.env   # une seule fois, puis y mettre l'adresse IP du PC
cd apps/mobile && npx expo start                # QR code pour Expo Go ; touche « w » : navigateur
npx nx test mobile                              # tests Jest (jest-expo)
```

- Expo se lance **directement** (pas par Nx) : c'est ce qui lui permet d'afficher le QR code et de
  réagir au clavier. Il lit son propre `apps/mobile/.env`.
- **Téléphone** : installer [Expo Go](https://expo.dev/go) ; le téléphone et le PC doivent être sur le
  même réseau Wi-Fi.
- **Adresse de l'API** : `EXPO_PUBLIC_API_URL`, validée au démarrage. Sur téléphone, `localhost`
  désigne le téléphone : mettre l'adresse IP du PC (`http://192.168.x.x:3000`).

## Site MJ (`apps/web`)

React + Vite, avec TanStack Router (routes par fichiers dans `src/routes/`) et TanStack Query.

```bash
cp apps/web/.env.example apps/web/.env   # une seule fois
npx nx serve web                         # http://localhost:5173 (démarre aussi l'API)
npx nx test web                          # tests Vitest
```

- **Adresse de l'API** : `VITE_API_URL` dans `apps/web/.env`, validée au démarrage.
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

Chaque PR et chaque push vers `main` ou une branche de sprint (`feat/SP-*`) déclenche le workflow
[`ci.yml`](.github/workflows/ci.yml). Seuls les projets touchés sont vérifiés (`nx affected`), sauf par Lighthouse, qui audite toujours les
deux applications web.

| Étape              | Contenu                                                       |
| ------------------ | ------------------------------------------------------------- |
| Secrets            | recherche de secrets dans l'historique (gitleaks)             |
| Qualité            | formatage, lint, typage (en parallèle des secrets)            |
| Build              | construction des projets touchés                              |
| Tests (couverture) | tests des projets touchés, rapports lcov conservés 7 jours    |
| Analyse SonarQube  | qualité du code et barrière de qualité _Sonar way_            |
| Lighthouse         | audit du site MJ et de la version web de l'application joueur |

Une étape en échec arrête la suite.

La barrière de qualité _Sonar way_ s'applique au **nouveau code** : couverture des tests ≥ 80 %,
notes A en fiabilité, sécurité et maintenabilité, points sensibles de sécurité tous relus. Son
résultat s'affiche dans chaque PR.

L'audit Lighthouse (après le build) bloque la fusion sous ces scores : performance ≥ 80,
accessibilité ≥ 90, bonnes pratiques ≥ 90 (seuils dans `apps/web/lighthouserc.json` et
`apps/mobile/lighthouserc.json`). Les scores s'affichent dans le résumé de l'exécution de la CI ;
le rapport complet est publié sur le stockage public temporaire de Lighthouse CI (lien gardé
7 jours) et dans les artefacts de la CI. Avec l'application GitHub « Lighthouse CI » et le secret
`LHCI_GITHUB_APP_TOKEN`, un contrôle `lhci` sur la PR mène directement au rapport.

## Versions

Les versions suivent [SemVer](https://semver.org/lang/fr/) et sont calculées par
[release-please](https://github.com/googleapis/release-please) à partir des titres de PR
(Conventional Commits) arrivés sur `main` :

- `feat` → version mineure, `fix` → correctif ; avant 1.0.0, un changement cassant (`!`) ne monte
  que la mineure ; première version : 0.1.0 ;
- release-please ouvre une PR de version (`CHANGELOG.md`, `package.json`) ; la fusionner crée
  l'étiquette et la release GitHub ;
- rubriques du CHANGELOG : Fonctionnalités, Corrections, Performances, Annulations, Maintenance.

Le titre de chaque PR est vérifié par la CI ([`pr-title.yml`](.github/workflows/pr-title.yml)) :
`type(RL-XXX): description` (ou `type(SP-XX): …` pour la fin de sprint).

## Contribuer

- Tickets : issues `RL-XXX` suivies dans le tableau du projet GitHub.
- Branches : `feat/SP-XX` pour le sprint, `feat/RL-XXX`, `fix/RL-XXX` ou `chore/RL-XXX` pour un
  ticket. Les PR visent la branche du sprint en cours, jamais `main`.
- Commits : `type(RL-XXX): description en français` (Conventional Commits), par exemple
  `feat(RL-007): ajoute la connexion joueur`.
- Issues : trois modèles (Fonctionnalité, Tâche technique, Anomalie) ; pas d'issue vierge.
- PR : le modèle rappelle `Closes #XXX` et la définition de terminé. À la fusion dans la branche du
  sprint, le ticket du titre (`type(RL-XXX): …`) et ceux cités par `Closes #XXX` sont fermés
  automatiquement ([`close-issues.yml`](.github/workflows/close-issues.yml)).

### Règles du dépôt

Deux règles de protection (rulesets GitHub), exportées dans [`.github/rulesets/`](.github/rulesets/) :

| Règle                               | `main`                                | `feat/SP-*`                           |
| ----------------------------------- | ------------------------------------- | ------------------------------------- |
| PR obligatoire (pas de push direct) | oui                                   | oui                                   |
| Push forcé                          | interdit                              | interdit                              |
| Suppression de la branche           | interdite                             | permise (fin de sprint)               |
| Méthode de fusion                   | commit de fusion                      | squash                                |
| Contrôles obligatoires              | CI (7 contrôles) + barrière SonarQube | CI (7 contrôles) + barrière SonarQube |

Un fichier exporté peut être réimporté dans _Settings → Rules → Rulesets → Import a ruleset_.

## Données de jeu

Les données de jeu utilisées pour le développement et les tests sont **inventées**. Aucun texte
des livres DRAGONS (Studio Agate) n'est présent dans ce dépôt.

## Licence

À définir.
