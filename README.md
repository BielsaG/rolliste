# Rolliste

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

## Vérifications

| Commande               | Rôle                                                            |
| ---------------------- | --------------------------------------------------------------- |
| `npm run lint`         | Analyse du code avec ESLint (le type `any` est interdit)        |
| `npm run format:check` | Vérification du formatage avec Prettier                         |
| `npm run format`       | Correction automatique du formatage                             |
| `npm run typecheck`    | Vérification des types TypeScript (mode strict) sur les projets |

## Contribuer

- Tickets : issues `RL-XXX` suivies dans le tableau du projet GitHub.
- Branches : `feat/SP-XX` pour le sprint, `feat/RL-XXX`, `fix/RL-XXX` ou `chore/RL-XXX` pour un
  ticket. Les PR visent la branche du sprint en cours, jamais `main`.
- Commits : `type(RL-XXX): description en français` (Conventional Commits), par exemple
  `feat(RL-007): ajoute la connexion joueur`.

## Données de jeu

Les données de jeu utilisées pour le développement et les tests sont **inventées**. Aucun texte
des livres DRAGONS (Studio Agate) n'est présent dans ce dépôt.

## Licence

À définir.
