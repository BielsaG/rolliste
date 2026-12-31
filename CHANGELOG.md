# Changelog

## [0.2.0](https://github.com/BielsaG/rolliste/compare/v0.1.0...v0.2.0) (2026-12-31)


### Fonctionnalités

* **RL-010:** valider les jetons Keycloak et ajouter GET /me ([#44](https://github.com/BielsaG/rolliste/issues/44)) ([cd42dfd](https://github.com/BielsaG/rolliste/commit/cd42dfd67a4f55a3a1b68cc0b6c325a555541ce1))
* **RL-011:** ajouter la connexion du joueur avec Keycloak ([#53](https://github.com/BielsaG/rolliste/issues/53)) ([726153a](https://github.com/BielsaG/rolliste/commit/726153a446818172d03b32e20ca2efba7e8240ae))
* **RL-014:** ajouter l'inscription du joueur ([#62](https://github.com/BielsaG/rolliste/issues/62)) ([3649299](https://github.com/BielsaG/rolliste/commit/3649299fea66525d8b786d1cf113ebe1dacf2e94))
* **RL-016:** ajouter la déconnexion du joueur ([#60](https://github.com/BielsaG/rolliste/issues/60)) ([62542ab](https://github.com/BielsaG/rolliste/commit/62542ab7ce51ba0686a52102dc8803ad2a056e47))
* **RL-018:** garder le joueur connecté ([#56](https://github.com/BielsaG/rolliste/issues/56)) ([0406665](https://github.com/BielsaG/rolliste/commit/0406665dbed23d7680824b894ddf300ba286cae8))
* **RL-042:** créer le profil local du joueur avec son tag ([#46](https://github.com/BielsaG/rolliste/issues/46)) ([20bea5c](https://github.com/BielsaG/rolliste/commit/20bea5c46a398526d72b5146455638c226fa0db4))
* **RL-045:** préfixer toutes les routes par /api/v1 ([#47](https://github.com/BielsaG/rolliste/issues/47)) ([1dff5e6](https://github.com/BielsaG/rolliste/commit/1dff5e6e601ac34b215383ab228fec1d67183045)), refs [#45](https://github.com/BielsaG/rolliste/issues/45)


### Corrections

* **RL-048:** fermer le ticket à partir du titre de la PR seulement ([#50](https://github.com/BielsaG/rolliste/issues/50)) ([e17abdd](https://github.com/BielsaG/rolliste/commit/e17abdd609f226113a01ddc26a2223588aab9722))
* **RL-058:** auditer l'accueil avec Lighthouse ([#59](https://github.com/BielsaG/rolliste/issues/59)) ([ccea013](https://github.com/BielsaG/rolliste/commit/ccea013b2330b189ae5531db10cdd9b54b4d5dff))


### Maintenance

* **RL-024:** ajouter l'audit Lighthouse des pages web ([#41](https://github.com/BielsaG/rolliste/issues/41)) ([b0b0651](https://github.com/BielsaG/rolliste/commit/b0b06518bbda6155de54cf92327800b6056303d2))
* **RL-038:** range le fichier Docker Compose dans docker/ ([#40](https://github.com/BielsaG/rolliste/issues/40)) ([5e5f345](https://github.com/BielsaG/rolliste/commit/5e5f345098d15d02ecd6a510ba7fc7343667bff3))
* **RL-039:** formater le code avec Prettier dans VS Code ([#52](https://github.com/BielsaG/rolliste/issues/52)) ([3271e3f](https://github.com/BielsaG/rolliste/commit/3271e3f6c375e802b408378dc84623e8e3c93974))
* **RL-049:** retirer les références d'ADR des commentaires du code ([#51](https://github.com/BielsaG/rolliste/issues/51)) ([c9bf179](https://github.com/BielsaG/rolliste/commit/c9bf1796b578d0de52a8a3410c7011328864f816))
* **RL-054:** ranger le mobile par fonctionnalité ([c4fa9a6](https://github.com/BielsaG/rolliste/commit/c4fa9a604dff8d5219fea419961643b386e990d9))
* **RL-054:** réorganisation code mobile ([#57](https://github.com/BielsaG/rolliste/issues/57)) ([c4fa9a6](https://github.com/BielsaG/rolliste/commit/c4fa9a604dff8d5219fea419961643b386e990d9))
* **SP-02:** fusion sprint 2 dans main ([ac02a09](https://github.com/BielsaG/rolliste/commit/ac02a09d3ba689766cfefde0e277938b0259d431))

## 0.1.0 (2026-12-19)


### Fonctionnalités

* **RL-007:** ajoute le squelette de l'API avec la sonde de santé et OpenAPI ([#31](https://github.com/BielsaG/rolliste/issues/31)) ([822a159](https://github.com/BielsaG/rolliste/commit/822a159c32559efd58250bb4f43712f10060392e))
* **RL-008:** ajoute le squelette de l'application joueur ([#32](https://github.com/BielsaG/rolliste/issues/32)) ([4cb1b6d](https://github.com/BielsaG/rolliste/commit/4cb1b6d206a14676c4818c5ca230f05a0c3e166e))
* **RL-009:** ajoute le squelette du site MJ ([#33](https://github.com/BielsaG/rolliste/issues/33)) ([433c9f0](https://github.com/BielsaG/rolliste/commit/433c9f008f93d64e6e8cc680930d9b3635c57559))


### Corrections

* **RL-028:** fermer aussi le ticket cité dans le titre de la PR ([#29](https://github.com/BielsaG/rolliste/issues/29)) ([eb3fa25](https://github.com/BielsaG/rolliste/commit/eb3fa25abeeb9418b49e19914aff86e6bc0f9852))
* **RL-035:** sécurise la CI et limite Sonar aux PR et à main ([#36](https://github.com/BielsaG/rolliste/issues/36)) ([0378dd4](https://github.com/BielsaG/rolliste/commit/0378dd4e0dd19c0389c82a0f4af44f317c29b2ee))


### Maintenance

* **RL-001:** initialiser le monorepo Nx ([a98aa42](https://github.com/BielsaG/rolliste/commit/a98aa42b54105571cbc411b798b5b45f258cc23c))
* **RL-002:** mettre en place l'environnement local ([#21](https://github.com/BielsaG/rolliste/issues/21)) ([6336b5f](https://github.com/BielsaG/rolliste/commit/6336b5f1f54fbe82be3b505b37a48f104804b573))
* **RL-003:** configurer le realm Keycloak ([#22](https://github.com/BielsaG/rolliste/issues/22)) ([25155e2](https://github.com/BielsaG/rolliste/commit/25155e28e091a11009399c03fc3c9a6745ec2bd9))
* **RL-004:** ajouter l'intégration continue ([#25](https://github.com/BielsaG/rolliste/issues/25)) ([a193589](https://github.com/BielsaG/rolliste/commit/a193589d8bc359e2173d9c2a7918de33acca09af))
* **RL-005:** ajouter les modèles et les règles du dépôt ([#27](https://github.com/BielsaG/rolliste/issues/27)) ([521f2d7](https://github.com/BielsaG/rolliste/commit/521f2d73e468464559b329fa36a80369d3e8fd92))
* **RL-006:** ajouter release-please et la vérification du titre des PR ([#30](https://github.com/BielsaG/rolliste/issues/30)) ([7a61c2e](https://github.com/BielsaG/rolliste/commit/7a61c2ee96425e6cce3a26cf396e6a9d2d54393e))
* **RL-023:** ajouter l'analyse SonarQube Cloud ([#26](https://github.com/BielsaG/rolliste/issues/26)) ([8d2abd6](https://github.com/BielsaG/rolliste/commit/8d2abd6ac9c7e580aac009f477d74d06f28e456a))
