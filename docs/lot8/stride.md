# Modélisation des menaces — DFD et STRIDE

**Périmètre :** BendSkin Go, lots 8 et 10  
**Références :** cahier des charges v1.0, lot 1 (RIS-01 à RIS-20, CS-12) et lot 2  
**Méthode :** STRIDE par flux, séance 13 (p. 299–321)

> Les menaces ci-dessous sont des scénarios à examiner, pas des vulnérabilités
> confirmées. Les exigences du cahier des charges déterminent les oracles ; le
> code sert ici à décrire les composants et les flux existants.

## 1. DFD textuel

```text
Acteurs externes
  Passager / Chauffeur / Administrateur
             |
             | navigateur : formulaires, coordonnées, actions,
             | commentaire, jeton Bearer
             v
  [Frontière B1 : navigateur / serveur HTTP]
             |
             v
  Application Next.js
    Pages web et client HTTP
             |
             v
  Routes API (src/app/api)
    auth, estimations, courses, admin, test
             |
             v
  Services et domaine (src/services, src/domain)
       |                         |
       | lectures/écritures      | demande de débit
       v                         v
  [Frontière B2]             Passerelle Mobile Money
  Depot                       simulée dans le processus
       |                         |
       +--> mémoire              +--> journal des débits acceptés
       |
       +--> MongoDB si MONGODB_URI est défini
             [Frontière B3 : processus applicatif / MongoDB]

  Services --------------------> Journal applicatif en mémoire
  Route GET /api/test/journal -> lignes du journal si TEST_MODE est actif
                                [Frontière B4 : observabilité de test]

  Route /api/test/reset et /api/test/passerelle
       -> contrôle des données et de la passerelle, réservé au mode de test
```

### Composants et frontières

- **Acteurs :** passager, chauffeur et administrateur utilisent l’interface
  web et les routes API.
- **Routes API :** décodent les requêtes HTTP, appellent les services et
  renvoient les réponses. L’authentification par jeton est transmise par le
  client sous forme de `Bearer`.
- **Services/domaine :** valident les règles métier, les rôles, les transitions,
  les entrées et les calculs.
- **Dépôt :** l’interface `Depot` est implémentée en mémoire pour les tests et
  la démonstration, ou par MongoDB lorsque `MONGODB_URI` est défini.
- **Passerelle :** `PasserelleSimulee` est une simulation locale ; ce DFD ne
  représente pas une connexion à un opérateur Mobile Money réel.
- **Journal :** les services y écrivent des événements ; l’API de lecture est
  conditionnée par `TEST_MODE`.
- **B1** sépare le navigateur, contrôlé par l’utilisateur, du serveur.
  **B2** représente la frontière logique entre l’application et le stockage
  externe éventuel. **B3** est effective avec MongoDB, mais pas avec le dépôt
  mémoire. **B4** correspond aux interfaces d’observation et de contrôle de
  test ; leur indisponibilité hors mode test est à vérifier selon le cahier.

## 2. Table STRIDE par flux

| Flux | STRIDE — menace à examiner | Traçabilité et traitement prévu |
|---|---|---|
| **F1 — Navigateur → routes API** : identifiants, requêtes, coordonnées et actions | **S** : usurpation d’un compte ou d’un rôle. **T** : altération des paramètres ou d’un commentaire. **R** : contestation d’une action insuffisamment journalisée. **I** : exposition d’identifiants ou de données personnelles. **D** : envoi répété ou entrées coûteuses. **E** : accès à une action ou ressource interdite. | Accès aux courses : **RIS-03 / EF-AUT-03, EF-CYC-02, ENF-SEC-01**. Jetons invalides : **RIS-10 / EF-AUT-03/04**. Contenu affiché : **RIS-11 / EF-NOT-03, ENF-SEC-03**. Inscription et entrées : **RIS-14 / EF-CHF-01 à 08**. La validation de recherche **EF-ADM-01** et le délai **ENF-PERF-04** n’ont pas de risque dédié dans le registre ; les tracer par exigence, sans leur attribuer un RIS inventé. |
| **F2 — Routes API ↔ services/domaine** : identité de session, rôle, état métier et données validées | **S** : session absente, expirée ou falsifiée acceptée. **T** : paramètres ou données métier manipulés. **R** : transition ou action non attribuable. **I** : retour de données d’une autre course. **D** : requête invalide ou répétée consommant des ressources. **E** : contournement des vérifications de rôle ou d’état. | Contrôle d’accès et propriété des courses : **RIS-03**. Validité des jetons : **RIS-10**. Validation d’inscription : **RIS-14**. Les cas F5-G02 à G05 et F5-L01 à L07, ainsi que F4-S07/S08 et F6-20/21, alimentent les tests d’accès prévus au lot 8. |
| **F3 — Services/domaine ↔ dépôt** : comptes, courses, chauffeurs et écritures financières | **S** : accès au dépôt par un acteur non autorisé. **T** : modification ou suppression de documents. **R** : écritures sans trace suffisante. **I** : divulgation de données personnelles ou de courses. **D** : indisponibilité ou surcharge du stockage. **E** : abus d’une faiblesse du contrôle d’accès pour lire/modifier d’autres données. | Confidentialité des journaux et données personnelles : **RIS-12 / ENF-CONF-01**. Accès aux courses : **RIS-03 / ENF-SEC-01**. Les contrôles d’accès réseau et de déploiement MongoDB ne sont pas établis par le DFD local ; ils ne sont pas déclarés vérifiés ici. |
| **F4 — Services ↔ passerelle simulée** : téléphone, montant et opérateur ; résultat de débit | **S** : réponse de paiement simulée ou usurpée. **T** : altération du montant, du téléphone ou du résultat. **R** : contestation d’un débit. **I** : divulgation du numéro. **D** : délai ou panne de la passerelle. **E** : déclenchement d’un paiement hors état autorisé. | Le double débit est **RIS-01** et relève du lot 5 : le risque est cité ici, mais n’est pas retesté dans le lot 8. Les échecs et délais de paiement relèvent aussi de **RIS-04**. La simulation locale ne permet pas de conclure sur l’authentification d’un opérateur réel. |
| **F5 — Services → journal ; route de test → journal** : événements d’inscription, connexion et paiement | **S** : fausse attribution de la source d’un événement. **T** : altération du journal. **R** : événement absent ou non attribuable. **I** : téléphone complet, mot de passe ou coordonnées GPS exposés. **D** : accumulation excessive de lignes. **E** : lecture du journal par un acteur non autorisé. | Confidentialité : **RIS-12 / ENF-CONF-01**. L’oracle de conformité doit vérifier les données après inscription, connexion et estimation ; le numéro doit respecter exactement le masque exigé par le cahier. L’accès à `/api/test/journal` doit être réservé au mode de test. |
| **F6 — Routes de test ↔ contexte applicatif** : réinitialisation, configuration de passerelle et inspection | **S** : acteur non autorisé utilisant une fonction de test. **T** : modification des données ou du mode de paiement. **R** : action de test non attribuable. **I** : lecture de journaux sensibles. **D** : réinitialisations répétées. **E** : emploi des interfaces de test en production. | **RIS-03** pour l’accès non autorisé et **RIS-12 / ENF-CONF-01** pour l’exposition des journaux. Le lot 1 demande de vérifier que ces interfaces sont absentes ou inaccessibles en production ; le statut précis doit suivre le cahier des charges, pas une hypothèse. |
| **F7 — Dépendances et pipeline → artefact applicatif** | **S** : source ou dépendance non fiable. **T** : dépendance ou artefact modifié. **R** : provenance de construction non traçable. **I** : exposition d’un secret CI. **D** : paquet malveillant ou indisponible. **E** : code de dépendance exécuté avec les privilèges du processus. | **ENF-SEC-04 / CS-12** : aucune vulnérabilité connue élevée ou critique. Cette exigence n’a pas de risque dédié dans le registre actuel ; la tracer par exigence et signaler l’absence de RIS dédié. Les contrôles bloquants Semgrep, `npm audit` et Trivy sont prévus à l’étape 2 du lot 8. |

## 3. Limites et suites

- Cette analyse décrit l’architecture observée dans le dépôt ; elle ne prouve
  pas la sécurité d’un déploiement ou d’une passerelle réelle.
- **RIS-01** est conservé dans l’analyse de paiement, mais sa campagne de test
  est celle du lot 5.
- Les exigences **ENF-SEC-02**, **ENF-SEC-04**, **ENF-PERF-04** et
  **EF-ADM-01** n’ont pas de risque dédié selon le lot 1 : elles doivent
  rester traçables par exigence et être signalées pour la matrice du lot 11.
- Les tests dynamiques, les scanners et la vérification des interfaces de test
  en production constituent des travaux distincts ; aucune conclusion de scan
  n’est portée par ce document.
