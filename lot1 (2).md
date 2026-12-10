# BendSkin Go — Lot 1 : matrice des risques et plan de test

**INF563 — Vérification et validation logicielle** · Master 2 professionnel SIGL  
**Groupe 08** · **Version :** 1.0 (finale)  
**Référentiel :** cahier des charges BendSkin Go, version 1.0 (CDC), unique oracle normatif du produit

> Fichier commun du groupe, à placer dans `docs/lot1.md`. Partie A : analyse des risques produit. Partie B : plan de test (modèle ISO/IEC/IEEE 29119-3). Les identifiants RIS-01 à RIS-20 et CE-/CS- restent stables pour tous les lots suivants.

## Sommaire

- [A. Analyse des risques produit](#a-analyse-des-risques-produit)
  - [A.1 Méthode de cotation](#a1-méthode-de-cotation)
  - [A.2 Registre des risques](#a2-registre-des-risques)
  - [A.3 Matrice de criticité 5 × 5](#a3-matrice-de-criticité-5--5)
  - [A.4 Cinq risques prioritaires](#a4-cinq-risques-prioritaires)
- [B. Plan de test](#b-plan-de-test)
  - [B.1 Périmètre](#b1-périmètre)
  - [B.2 Niveaux de test](#b2-niveaux-de-test)
  - [B.3 Techniques retenues pour chaque risque](#b3-techniques-retenues-pour-chaque-risque)
  - [B.4 Environnement](#b4-environnement)
  - [B.5 Critères d'entrée](#b5-critères-dentrée)
  - [B.6 Critères de sortie](#b6-critères-de-sortie)
  - [B.7 Livrables](#b7-livrables)

---

## A. Analyse des risques produit

### A.1 Méthode de cotation

La stratégie est fondée sur les risques (cours, diapositive 234). La criticité est calculée par **C = P × I**, avec P la probabilité et I l'impact, chacun sur une échelle de 1 à 5. Les cotations sont des hypothèses qualitatives : aucune mesure empirique de fréquence ou d'impact n'est disponible à ce stade.

**Tableau 1 — Échelles de cotation**

| Note | Probabilité (P) | Impact (I) |
| --- | --- | --- |
| 1 | Exceptionnelle | Négligeable |
| 2 | Peu probable | Mineur |
| 3 | Possible | Modéré |
| 4 | Probable | Majeur |
| 5 | Particulièrement plausible | Critique |

**Priorités :** basse (1–5), moyenne (6–12), haute (13–25). À score égal, l'impact le plus élevé est prioritaire, puis l'identifiant croissant. Les seuils sont des choix méthodologiques validés avec la matrice, non des exigences du CDC.

### A.2 Registre des risques

Les risques décrivent des défauts potentiels, et non des anomalies observées. Les clauses renvoient au CDC v1.0.

**Tableau 2 — Registre des 20 risques produit**

| ID | Risque | Clause CDC | P | I | C | Priorité | Justification (hypothèse) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RIS-01 | Double débit concurrent | EF-PAI-03 | 5 | 5 | **25** | Haute | Les requêtes simultanées peuvent compromettre l'atomicité et débiter deux fois le passager. |
| RIS-02 | Calcul incorrect du tarif | EF-TAR-03 à 07 ; EF-PAI-02 | 5 | 4 | **20** | Haute | Les tranches, majorations et arrondis multiplient les cas d'erreur financière. |
| RIS-03 | Accès non autorisé aux courses | EF-AUT-03 ; EF-CYC-02 ; ENF-SEC-01 | 4 | 5 | **20** | Haute | Une vérification insuffisante des droits expose ou permet de modifier des courses tierces. |
| RIS-04 | Incohérence après échec du paiement | EF-PAI-04/06 ; ENF-ROB-01 | 4 | 5 | **20** | Haute | Un refus ou un délai dépassé peut laisser la course ou les écritures dans un état incohérent. |
| RIS-05 | Transition d'état interdite | §2.5 F5 ; EF-CYC-01 | 4 | 5 | **20** | Haute | Une transition invalide peut compromettre le cycle de vie de la course. |
| RIS-06 | Erreur de commission ou de comptabilité | EF-PAI-05/07 | 3 | 5 | **15** | Haute | Une erreur d'arrondi ou d'écriture peut rompre l'équilibre comptable. |
| RIS-07 | Attribution à un chauffeur non éligible | EF-ATT-01 | 4 | 4 | **16** | Haute | La combinaison des conditions d'éligibilité peut conduire à une attribution invalide. |
| RIS-08 | Calcul incorrect de distance GPS | EF-TAR-01/02 ; EF-PAI-01 | 4 | 4 | **16** | Haute | Les calculs géographiques et les arrondis peuvent fausser la distance et le tarif. |
| RIS-09 | Frais ou sanctions d'annulation incorrects | §2.6 F6, R1–R5 | 4 | 4 | **16** | Haute | Le délai et l'état de la course déterminent des frais et sanctions différents. |
| RIS-10 | Acceptation d'un jeton invalide | EF-AUT-03/04 | 3 | 5 | **15** | Haute | Un contrôle incomplet du jeton peut permettre un accès sans authentification valide. |
| RIS-11 | Exécution de contenu malveillant | EF-NOT-03 ; ENF-SEC-03 | 3 | 5 | **15** | Haute | Un commentaire interprété comme du code peut compromettre la sécurité du navigateur. |
| RIS-12 | Divulgation de données personnelles | ENF-CONF-01 | 3 | 5 | **15** | Haute | Les journaux peuvent exposer des données personnelles interdites. |
| RIS-13 | Mauvaise gestion du fuseau horaire | EF-TAR-06 ; EF-CHF-06 ; ENF-HOR-01 | 4 | 4 | **16** | Haute | L'heure du serveur peut fausser l'âge ou la majoration nocturne. |
| RIS-14 | Inscription d'un chauffeur invalide | EF-CHF-01 à 08 | 3 | 4 | **12** | Moyenne | Les nombreuses contraintes de saisie peuvent être appliquées incomplètement. |
| RIS-15 | Lenteur des estimations | ENF-PERF-01 | 3 | 4 | **12** | Moyenne | La charge simultanée peut dégrader la latence ou le taux d'erreur. |
| RIS-16 | Statistiques administratives incorrectes | EF-ADM-02 | 3 | 4 | **12** | Moyenne | Une agrégation incorrecte peut fausser les indicateurs financiers. |
| RIS-17 | Notation multiple ou prématurée | EF-NOT-01/02 | 3 | 3 | **9** | Moyenne | Une notation répétée ou avant paiement peut fausser la moyenne. |
| RIS-18 | Rejet des noms accentués valides | EF-CHF-01 ; EF-AUT-01 | 2 | 2 | **4** | Basse | Une validation limitée à ASCII peut rejeter des noms pourtant autorisés. |
| RIS-19 | Croissance continue de la mémoire | ENF-PERF-03 | 3 | 4 | **12** | Moyenne | Une accumulation de ressources peut dégrader la disponibilité à long terme. |
| RIS-20 | Lenteur du back-office | EF-ADM-03 ; ENF-PERF-02 | 3 | 3 | **9** | Moyenne | Une agrégation inefficace peut ralentir les statistiques lorsque le volume augmente. |

### A.3 Matrice de criticité 5 × 5

Les cellules contiennent les identifiants des risques et le score C = P × I. L'axe vertical représente la probabilité, l'axe horizontal l'impact.

**Tableau 3 — Matrice probabilité × impact**

| P \ I | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| **5** | 5 — | 10 — | 15 — | 20 : RIS-02 | 25 : RIS-01 |
| **4** | 4 — | 8 — | 12 — | 16 : RIS-07, RIS-08, RIS-09, RIS-13 | 20 : RIS-03, RIS-04, RIS-05 |
| **3** | 3 — | 6 — | 9 : RIS-17, RIS-20 | 12 : RIS-14, RIS-15, RIS-16, RIS-19 | 15 : RIS-06, RIS-10, RIS-11, RIS-12 |
| **2** | 2 — | 4 : RIS-18 | 6 — | 8 — | 10 — |
| **1** | 1 — | 2 — | 3 — | 4 — | 5 — |

**Bilan :** 13 risques hauts (65 %), 6 moyens (30 %) et 1 bas (5 %).

### A.4 Cinq risques prioritaires

**Tableau 4 — Priorités et justification des techniques**

| Rang / ID | Score | Technique et justification |
| --- | --- | --- |
| 1 / RIS-01 | 25 | Concurrence et invariants : vérifier qu'une seule demande de paiement réussit et qu'aucun double débit n'est observé. |
| 2 / RIS-03 | 20 | Tables de décision et classes d'équivalence : croiser rôles, propriété des courses et autorisations. |
| 3 / RIS-04 | 20 | Injection de fautes, transitions et limites temporelles : contrôler le retour à un état cohérent après refus ou délai dépassé. |
| 4 / RIS-05 | 20 | Transitions d'états : couvrir les transitions autorisées et interdites du cycle de vie. |
| 5 / RIS-02 | 20 | Valeurs limites, classes d'équivalence et tables de décision : vérifier les seuils de distance, attente, heure et arrondis. |

La priorité détermine l'effort de conception et l'ordre de vérification, sous réserve des dépendances techniques. Tous les risques restent dans le périmètre.

---

## B. Plan de test

Modèle ISO/IEC/IEEE 29119-3. Le CDC v1.0 est l'unique oracle normatif du produit.

### B.1 Périmètre

**Tableau 5 — Périmètre fonctionnel**

| Fonctionnalité | Éléments à vérifier |
| --- | --- |
| F1 — Inscription chauffeur | Validation des champs, unicité du téléphone |
| F2 — Authentification | Inscription, connexion, jetons, autorisations |
| F3 — Estimation du tarif | Distance, attente, majoration, arrondis |
| F4 — Attribution chauffeur | Éligibilité, proximité, disponibilité |
| F5 — Cycle de vie | Transitions d'états, droits des acteurs |
| F6 — Annulation | Frais, avertissements, suspension |
| F7 — Fin de course et paiement | Calculs, transactions, concurrence, comptabilité |
| F8 — Notation | Validité, unicité, affichage des avis |
| F9 — Back-office | Recherche, filtrage, statistiques |

Le périmètre non fonctionnel inclut la performance, la sécurité, la confidentialité, la robustesse et l'horloge (§3 du CDC).

**Hors périmètre :** correction des défauts, modification de `src/`, transactions Mobile Money réelles et fonctionnalités non spécifiées.

### B.2 Niveaux de test

**Tableau 6 — Niveaux retenus**

| Niveau | Objectif | Outils |
| --- | --- | --- |
| Unitaire | Vérifier les fonctions métier exportées | Vitest |
| Intégration | Vérifier les routes API, contrats et interactions avec MongoDB | Vitest, Pact, MongoDB |
| Système | Vérifier les parcours complets des trois rôles | Playwright |
| Acceptation (proposé) | Évaluer la conformité globale au CDC | Résultats des vérifications |

Ces niveaux sont complétés par les tests de performance, de sécurité, de mutation et la vérification formelle. Aucune campagne d'acceptation distincte n'est imposée par l'énoncé.

### B.3 Techniques retenues pour chaque risque

**Tableau 7 — Correspondance risques et techniques**

| ID | Risque produit | Score | Priorité | Technique retenue |
| --- | --- | --- | --- | --- |
| RIS-01 | Double débit concurrent | 25 | Haute | Concurrence, invariants, vérification formelle |
| RIS-02 | Calcul incorrect du tarif | 20 | Haute | Classes d'équivalence, valeurs limites |
| RIS-03 | Accès non autorisé aux courses | 20 | Haute | Tables de décision, tests négatifs |
| RIS-04 | Incohérence après échec du paiement | 20 | Haute | Injection de fautes, transitions d'états |
| RIS-05 | Transition d'état interdite | 20 | Haute | Transitions d'états, vérification formelle |
| RIS-06 | Erreur de commission ou de comptabilité | 15 | Haute | Oracle numérique, invariants comptables |
| RIS-07 | Attribution à un chauffeur non éligible | 16 | Haute | Tables de décision, limites, MC/DC |
| RIS-08 | Calcul incorrect de distance GPS | 16 | Haute | Métamorphiques, oracle de référence, solution manufacturée |
| RIS-09 | Frais ou sanctions d'annulation incorrects | 16 | Haute | Tables de décision, valeurs limites |
| RIS-10 | Acceptation d'un jeton invalide | 15 | Haute | Classes d'équivalence, tests négatifs |
| RIS-11 | Exécution de contenu malveillant | 15 | Haute | Tests d'injection XSS |
| RIS-12 | Divulgation de données personnelles | 15 | Haute | Inspection des journaux |
| RIS-13 | Mauvaise gestion du fuseau horaire | 16 | Haute | Valeurs limites, contrôle de l'horloge |
| RIS-14 | Inscription d'un chauffeur invalide | 12 | Moyenne | Classes d'équivalence, limites, fuzzing |
| RIS-15 | Lenteur des estimations | 12 | Moyenne | Tests de charge |
| RIS-16 | Statistiques administratives incorrectes | 12 | Moyenne | Oracle de référence, intégration |
| RIS-17 | Notation multiple ou prématurée | 9 | Moyenne | Transitions d'états, tests négatifs |
| RIS-18 | Rejet des noms accentués valides | 4 | Basse | Classes d'équivalence |
| RIS-19 | Croissance continue de la mémoire | 12 | Moyenne | Tests d'endurance |
| RIS-20 | Lenteur du back-office | 9 | Moyenne | Tests de charge, profilage |

### B.4 Environnement

**Tableau 8 — Configuration technique**

| Composant | Configuration ou outil |
| --- | --- |
| Application et exécution | Version fournie ; Node.js 22, Next.js 15, TypeScript ; `npm ci`, `npm run dev` |
| Stockage | En mémoire ; MongoDB 7 réel pour les lots 4 et 7 |
| Mode et horloge | `TEST_MODE=1` ; Africa/Douala (UTC+1) |
| Tests et mesure | Vitest, Pact, Stryker, Playwright, k6 |
| Sécurité | ESLint, Semgrep, npm audit, Trivy, OWASP ZAP |
| Vérification formelle et CI | TLA+/TLC ; GitHub Actions ou GitLab CI |
| Données | Comptes de démonstration et données fictives |

Les interfaces de test du CDC §4.1 permettent de contrôler l'horloge, simuler la passerelle, observer les débits et les journaux et réinitialiser les données. **Leur absence en production sera vérifiée.**

### B.5 Critères d'entrée

**Tableau 9 — Critères d'entrée**

| ID | Critère |
| --- | --- |
| CE-01 | CDC v1.0 disponible. |
| CE-02 | Matrice des risques et plan de test validés. |
| CE-03 | Version de l'application identifiée. |
| CE-04 | Application et dépendances installées. |
| CE-05 | Environnements et outils opérationnels pour les lots concernés. |
| CE-06 | Données et oracles définis avant l'exécution des tests concernés. |

### B.6 Critères de sortie

**Tableau 10 — Critères de sortie**

| ID | Critère | Seuil ou objectif |
| --- | --- | --- |
| CS-01 | Couverture des risques | 100 % visés, priorité aux risques hauts |
| CS-02 | Exécution des tests | 100 % visés |
| CS-03 | Mutation sur `src/domain` | ≥ 80 % (lot 3) |
| CS-04 | Couverture des branches | ≥ 80 % (proposition) |
| CS-05 | MC/DC de l'éligibilité | 100 % (lot 3) |
| CS-06 | Routes API | Toutes ; parcours MongoDB et contrats Pact demandés (lot 4) |
| CS-07 | Transitions d'états | Toutes les permises et interdites (lot 2) |
| CS-08 | Parcours E2E | Au moins 5, couvrant les trois rôles (lot 6) |
| CS-09 | Performance estimations | p95 < 300 ms ; erreurs < 1 % ; 20 VU, 1 min (ENF-PERF-01) |
| CS-10 | Performance statistiques | p95 < 500 ms ; 10 000 courses payées (ENF-PERF-02) |
| CS-11 | Stabilité mémoire | Pas de croissance continue ; 30 min à charge constante (ENF-PERF-03) |
| CS-12 | Sécurité des dépendances | Aucune vulnérabilité connue élevée ou critique (ENF-SEC-04) |
| CS-13 | Vérification formelle | Trois propriétés vérifiées ou violations documentées (lot 9) |
| CS-14 | Anomalies | Tous les défauts confirmés documentés et reliés aux tests |
| CS-15 | Traçabilité | Exigences, tests et anomalies reliés |

Les critères de conformité non satisfaits seront documentés. La fin de campagne ne signifie pas que le produit est conforme. Les tests révélant un défaut restent actifs, en échec, préfixés `ANO-` et exécutés dans un job CI distinct autorisé à échouer (lot 10).

### B.7 Livrables

**Tableau 11 — Livrables attendus**

| Lot | Livrable |
| --- | --- |
| 1 | Matrice des risques et plan de test |
| 2 | Dossier de conception des tests |
| 3 | Tests unitaires, rapports de couverture et de mutation |
| 4 | Tests API, intégration MongoDB et contrats Pact |
| 5 | Tests de calculs, paiements et concurrence |
| 6 | Scénarios Playwright |
| 7 | Scripts k6, rapports de performance et de profilage |
| 8 | Analyse STRIDE, tests et rapports de sécurité |
| 9 | Modèle TLA+ et résultats TLC |
| 10 | Pipeline d'intégration continue |
| 11 | Rapports d'anomalies, matrice de traçabilité et rapport final de dix pages au plus |
| Transversal | Journal d'utilisation de l'IA |

---

**Références documentaires :** BendSkin Go — Cahier des charges v1.0 ; Projet final INF563, BendSkin Go (énoncé) ; support INF563, séance 10.
