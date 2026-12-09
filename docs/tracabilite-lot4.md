# Matrice de traçabilité — Lot 4 — Estimations

**BendSkin Go / G08 — Kamga (Marilane)**  
**Référence :** CDC v1.0, §2.3 (p. 3–4), ENF-HOR-01 (§3, p. 6).  
**Périmètre :** `POST /api/estimations`, tests API en processus, dépôt mémoire.  
**Date de consolidation :** 09/12/2026. Commit applicatif : à compléter.

Cette contribution est destinée à la matrice commune du lot 11, selon l'annexe B de l'énoncé. Les risques ci-dessous sont décrits sans inventer les identifiants du lot 1 ; les codes et niveaux officiels restent à reporter depuis la matrice du groupe. Les numéros de tests désignent `API-EST-xx` dans `tests/api/estimation.api.test.ts`, éventuellement préfixés par `ANO-xx`.

## 1. Traçabilité exigences–risques–techniques–tests

**Tableau 1 — Couverture fonctionnelle constatée**

| Exigence | Risque (libellé provisoire) | Technique | Tests associés | Résultat | Anomalie |
|---|---|---|---|---|---|
| F3 — accès public | Estimation inaccessible | Cas nominal sans jeton | 03 | Succès | — |
| F3 — attente facultative | Valeur par défaut erronée | Omission de champ | 23 | Succès | — |
| F3 — heure facultative | Heure par défaut erronée | Horloge contrôlée | 80, 81 | Succès | — |
| EF-TAR-01 | Distance erronée | Oracle indépendant, symétrie, points identiques, plan factoriel | 04, 07, 37, 75, 82–85 | Mixte : 75, 84, 85 échouent | [ANO-04](anomalies/ANO-04-distance-nulle.md) |
| EF-TAR-02 | Distance estimée erronée | Trajets méridiens, valeurs limites | 07, 24–34, 37, 75, 76–79, 82–85 | Distances non numériques pour 75, 84, 85 ; 28, 31, 34 ont une distance correcte mais échouent sur les tranches | ANO-04 |
| EF-TAR-03 | Tranches erronées | Valeurs limites | 08, 24–34, 75–79, 82–85 | Écarts pour 28, 31, 34 ; propagation possible pour 75, 84, 85 | [ANO-01](anomalies/ANO-01-tranches-distance.md), ANO-04 |
| EF-TAR-04 | Attente surfacturée | Classes d'équivalence, valeurs limites, relations métamorphiques | 23, 38–53 | 40–50 échouent ; 51–53 réussissent pour les relations testées | [ANO-02](anomalies/ANO-02-facturation-attente.md) |
| EF-TAR-05 | Sous-total erroné | Oracle tarifaire indépendant (sous-total indirectement vérifié) | 08, 24–34, 38–50 | Montants erronés liés aux tranches ou minutes ; pas de preuve d'un défaut indépendant du sous-total | ANO-01, ANO-02 |
| EF-TAR-06 | Majoration incorrecte | Frontières horaires, équivalence ISO, combinaisons | 54–74, 75–79 | 11 échecs horaires ; 75 échoue sur les valeurs numériques | [ANO-03](anomalies/ANO-03-fuseau-horaire.md), ANO-04 (indirect) |
| EF-TAR-07 | Montant final incorrect | Minimum, arrondi supérieur, combinaison jour/nuit | 05, 08, 24–34, 38–50, 54–81, 82–85 | Mixte ; 76–79 réussissent. Écarts de montant propagés par les anomalies connues ; pas de preuve d'un défaut autonome d'arrondi | ANO-01 à ANO-04 |
| EF-TAR-08 | Entrées invalides acceptées / zone mal contrôlée | Bornes GPS, attente invalide, limite 30000 m | 02 (test fourni), 09–22, 33–36 | Statuts conformes dans les cas testés ; 34 échoue sur tranches/montant et non sur le statut ; libellé exact « distance hors zone » non asserté | — pour les statuts |
| EF-TAR-09 | Réponse inexploitable | Assertions sur les champs et leurs valeurs | 06, 75, 82–85 | Mixte : 75, 84, 85 échouent | ANO-04 |
| ENF-HOR-01 | Dépendance au fuseau serveur | UTC vs UTC+1, frontières | 54–74 | 11 échecs horaires | ANO-03 |

Les verdicts portent sur les assertions réellement effectuées et non sur une preuve exhaustive de chaque exigence. Le test 68 échoue avant la deuxième assertion ; l'équivalence des deux représentations n'est pas démontrée. Les tests 51–53 ne valident ni le contenu absolu des tarifs ni la capacité/TTL du cache.

## 2. Bilan par groupe

**Tableau 2 — Résultats consolidés**

| Groupe | Total | Réussites | Échecs |
|---|---:|---:|---:|
| Tests fournis (01–02, numéros de suivi) | 2 | 2 | 0 |
| A (03–08) | 6 | 6 | 0 |
| B (09–23) | 15 | 15 | 0 |
| C (24–37) | 14 | 11 | 3 |
| D (38–50) | 13 | 2 | 11 |
| D bis (51–53) | 3 | 3 | 0 |
| E (54–68) | 15 | 8 | 7 |
| E bis (69–74) | 6 | 2 | 4 |
| F (75–81) | 7 | 6 | 1 |
| F bis (82–85) | 4 | 2 | 2 |
| **Total** | **85** | **57** | **28** |

83 tests ajoutés ; 67,06 % de réussite globale ; 57/57 hors anomalies connues. La dernière campagne à 85 tests est confirmée par l'étudiante, mais son journal complet n'a pas été transmis. Les journaux précédents démontrent les échecs représentatifs et les résultats des groupes. Les deux tests initiaux ne portent pas nécessairement les identifiants 01 et 02 dans le code : ces numéros sont utilisés ici uniquement pour le suivi.

**Tableau 3 — Registre des anomalies**

| ID | Tests révélateurs | Attendu / observé représentatif | Sévérité proposée |
|---|---|---|---|
| [ANO-01](anomalies/ANO-01-tranches-distance.md) | 28, 31, 34 | 2 / 3 tranches à 2000 m | Majeure |
| [ANO-02](anomalies/ANO-02-facturation-attente.md) | 40–50 | 2025 / 90525 FCFA à 3600 s | Critique |
| [ANO-03](anomalies/ANO-03-fuseau-horaire.md) | 55, 56, 61, 62, 65, 67, 68, 69, 70, 72, 73 | 800 / 600 FCFA à 22 h | Majeure |
| [ANO-04](anomalies/ANO-04-distance-nulle.md) | 75, 84, 85 | distance 0 / null, prix 500 / null (75 isolé) | Majeure |

## 3. Reproduction des campagnes

```powershell
npm run test:api -- -t "ANO-04"
npm run test:api -- -t "^(?!.*ANO-).*"
npm run test:api
```

Résultats confirmés oralement/par message par l'étudiante : respectivement 3 échecs et 82 filtrés ; 57 réussites et 28 filtrés ; 57 réussites et 28 échecs. Le filtrage ne désactive aucun test : la campagne complète les exécute tous.

## 4. Limites et travail restant

- Couverture fonctionnelle partielle de F3 : libellé d'erreur exact, couverture exhaustive de tous les types d'entrées et toutes combinaisons non démontrés.
- Conformité du cache (capacité et TTL), performances et sécurité non démontrées par ces essais.
- Version conforme/corrigée non testée ; absence de faux positifs non prouvée empiriquement.
- Aucun paiement réel testé ici ; causes techniques non confirmées.
- Autres routes, intégration réelle MongoDB et contrats Pact du lot 4 restent à réaliser.
- SHA de la version testée, risques du lot 1, unicité des identifiants et sévérités à valider avec le groupe.
- Vérifier localement l'intégrité de src/ et l'état Git avant commit. Aucun push demandé à cette étape.
