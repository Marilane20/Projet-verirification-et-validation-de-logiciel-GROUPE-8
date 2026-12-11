# BendSkin Go — Rapport de test du lot 4

**INF563 — Vérification et validation logicielle | Master 2 | Groupe G08**  
Campagne API du 10 décembre 2026 — rapport consolidé le 11 décembre 2026  
Référentiel normatif : cahier des charges BendSkin Go v1.0.  
Version Git exacte testée : non renseignée ; aucun commit de référence consigné.

## 1. Objectifs et périmètre

Le lot 4 vise à vérifier les routes de l’API (statuts HTTP, contenu des réponses et droits d’accès), à exercer un parcours complet contre le serveur avec MongoDB et à établir deux interactions contractuelles du point de vue d’un futur client mobile. Ces objectifs proviennent du lot 4 de l’énoncé, p. 3. Le présent rapport constitue la contribution du lot 4 au rapport final demandé au lot 11 ; il ne couvre pas l’ensemble du projet.

Le cahier des charges est l’oracle de référence. Les tests révélant des écarts restent actifs et leurs attentes ne sont pas ajustées au comportement défectueux. Les tests API utilisent `tests/helpers/api.ts` ; les tests d’intégration utilisent des requêtes HTTP vers le serveur réel ; les tests de contrat utilisent Pact JS.

## 2. Environnement et démarche

| Élément | Configuration déclarée |
|---|---|
| API | Windows, PowerShell, Vitest 3.2.7, dépôt de test en mémoire, appels directs aux handlers |
| Configuration API | `vitest.api.cdc.config.ts`, TEST_MODE=1, TZ=UTC, PASSERELLE_TIMEOUT_MS=5000 |
| Intégration | Docker, serveur Next.js, MongoDB 7, port HTTP 3000, mode test, délai passerelle 5000 ms |
| Contrat | Pact JS 17.1.4, consommateur BendSkinGoMobile, fournisseur déclaré BendSkinGoAPI |
| Horloge | Instants ISO explicites ; Date simulée pour les diagnostics ciblés d’expiration et d’âge |
| Isolation | Réinitialisation des données de démonstration entre scénarios indépendants |

Techniques mobilisées : partitions d’équivalence, valeurs limites, tables de décision, transitions d’état, séquences d’opérations, relations métamorphiques, vérification des rôles, concurrence, injection de pannes et invariants comptables observables. Les données de test incluent des entrées valides et invalides, des comptes de démonstration et des parcours nominaux ou dégradés.

## 3. Résultats et métriques

### Tableau 1 — Campagne API finale

| Fonctionnalité / fichier | Exécutés | PASS | FAIL | Réussite |
|---|---:|---:|---:|---:|
| F1 — `chauffeurs.api.test.ts` | 141 | 130 | 11 | 92,20 % |
| F2 — `auth.api.test.ts` | 69 | 60 | 9 | 86,96 % |
| F3 — `estimation.api.test.ts` | 85 | 57 | 28 | 67,06 % |
| F4–F8 — `courses.api.test.ts` | 91 | 83 | 8 | 91,21 % |
| F9 — `admin.api.test.ts` | 24 | 24 | 0 | 100 % |
| **Total** | **410** | **354** | **56** | **86,34 %** |

Source : rapport JSON de la campagne lancée le 10/12/2026 à 15:47:24 (Douala), relu et compté par statut de test. Cinq fichiers, dont quatre comportent des échecs ; aucun test ignoré ou en attente. Intervalle entre le début déclaré et la fin du dernier fichier : environ 92,45 s (pas une mesure de performance applicative). Les 56 échecs portent tous un identifiant ANO. Les assertions souples multiples d’un même test ne sont comptées qu’une fois.

### Tableau 2 — Consolidation des trois niveaux

| Niveau | Total | PASS | FAIL | Réussite |
|---|---:|---:|---:|---:|
| API | 410 | 354 | 56 | 86,34 % |
| Intégration HTTP / MongoDB | 4 | 3 | 1 | 75,00 % |
| Contrat consommateur Pact | 2 | 2 | 0 | 100,00 % |
| **Total** | **416** | **359** | **57** | **86,30 %** |

Les résultats d’intégration et de contrat proviennent d’exécutions antérieures distinctes, rapportées dans les échanges de travail. Il ne s’agit pas d’une exécution unique des 416 tests. Le taux de réussite est calculé par PASS / total exécuté ; il ne mesure ni la couverture du code ni celle des exigences.

### Tableau 3 — Intégration et contrat

| Test | Scénario | Verdict |
|---|---|---|
| INT-01 | Parcours nominal complet : création, attribution, arrivée, démarrage, fin, paiement et notation ; montant 500, commission 75, net 425 FCFA | PASS |
| INT-02 | Paiement nominal avec latence 3000 ms | PASS |
| INT-03 | Délai dépassé (6000 ms configurés) : HTTP 504 et retour TERMINEE attendus ; HTTP 200, PAYEE, OK et statistiques augmentées sans débit observé | FAIL — ANO-12 |
| INT-04 | Paiements concurrents : une réussite, un conflit et un seul débit | PASS |
| Pact estimation | POST /api/estimations : interaction nominale consommateur | PASS |
| Pact consultation | GET /api/courses/:id : interaction nominale consommateur | PASS |

Les deux interactions Pact figurent dans `tests/contrat/pacts/BendSkinGoMobile-BendSkinGoAPI.json`. La vérification du fournisseur réel n’a pas été effectuée : les succès consommateurs ne prouvent pas à eux seuls la conformité du serveur.

## 4. Défauts observés

### Tableau 4 — Synthèse des anomalies et preuves

| ID | Clause | Tests révélateurs (préfixes API abrégés) | Attendu → observé | Échecs API |
|---|---|---|---|---:|
| ANO-01 | EF-TAR-02/03/07 | EST-28,31,34 | À 2000 m : 2 tranches, 500 FCFA → 3 tranches, 525 FCFA | 3 |
| ANO-02 | EF-TAR-04 | EST-40–50 | 3600 s : 57 min, 2025 FCFA → 3597 min, 90525 FCFA | 11 |
| ANO-03 | EF-TAR-06, ENF-HOR-01 | EST-55,56,61,62,65,67,68,69,70,72,73 | À 22 h Douala, 800 FCFA → 600 FCFA | 11 |
| ANO-04 | EF-TAR-01/02/07 | EST-75,84,85 | Points identiques : 0 m, 500 FCFA → distance et montant null | 3 |
| ANO-05 | EF-CHF-01, EF-AUT-01 | CHF-01,12,13,15 ; AUT-02,04,07,09,10 | Nom accentué valide : 201 → 400 | 9 |
| ANO-06 | EF-CHF-02, EF-AUT-01 | CHF-27 ; AUT-21,34,35 | Téléphone à 8 chiffres après +237 : 400 → 201 | 4 |
| ANO-07 | EF-CYC-02, EF-AUT-03 | AUT-60 ; CRS-16,17 | Consultation par acteur non autorisé : 403 → 200 | 3 |
| ANO-08 | EF-CHF-05 | CHF-69,73 | Plaque non conforme : 400 → 201 | 2 |
| ANO-09 | EF-CHF-06 | CHF-81,92,133,139 | Avant 21 ans révolus : 400 → 201, y compris avec Date simulée | 4 |
| ANO-10 | EF-ATT-01 | CRS-12 | Exclusion du chauffeur indisponible → réattribution du même chauffeur | 1 |
| ANO-11 | F6-R4 | CRS-39 | Annulation par le passager après arrivée : 300 FCFA → 0 FCFA | 1 |
| ANO-12 | EF-PAI-06/07, ENF-ROB-01 | CRS-50,85 ; INT-03 | 504, TERMINEE, DELAI, comptabilité inchangée → 200, PAYEE, OK, statistiques augmentées sans débit observé | 2 |
| ANO-13 | F6-R5, EF-ATT-01 | CRS-79 | Exclusion après trois annulations chauffeur → nouvelle attribution | 1 |
| ANO-14 | — | CRS-83,89 (PASS) | Qualification initiale retirée après correction du délai de test de 200 à 5000 ms | 0 |
| ANO-15 | EF-ATT-01 | CRS-10 | Rayon de 3 km maximum → même chauffeur attribué à des départs incompatibles après réinitialisations | 1 |
| **Total** | | | | **56** |

Quatorze identifiants d’anomalies sont retenus ; ANO-14 est conservée comme trace de requalification, pas comme défaut indépendant. ANO-12 est également reproduite en intégration. Les identifiants ne représentent pas nécessairement quatorze causes techniques distinctes. Les gravités proposées figurent dans le registre consolidé et restent à valider. Les preuves de l’ANO-15 reposent sur la stabilité des positions de démonstration entre réinitialisations ; les positions exactes ne sont pas toutes exposées. ANO-10 ne démontre pas à elle seule la violation d’EF-ATT-03. L’absence de faux positifs sur une version corrigée n’a pas été vérifiée.

## 5. Risques résiduels et limites

### Tableau 5 — Risques et travaux complémentaires

| Domaine | Risque ou limite | Suite recommandée |
|---|---|---|
| Paiement | Course marquée payée malgré un dépassement de délai et incohérence comptable observable | Priorité haute : ANO-12, contrôles après correction |
| Confidentialité | Accès non autorisé à une course | Priorité haute : ANO-07, vérification des droits après correction |
| Tarification | Surfacturation, sous-facturation nocturne, résultats non numériques | Lots de calculs et de bout en bout ; ANO-01 à 04 |
| Attribution | Éligibilité et suspension non respectées ; départage lexicographique non démontré | Compléter la preuve de couverture F4 lors des travaux concernés |
| Inscription | Noms valides refusés, formats invalides et âge insuffisant acceptés | ANO-05/06/08/09 ; vérifier les parcours UI au lot 6 |
| Interface | Affichage textuel des commentaires (EF-NOT-03) non vérifié par les tests API | Lot 6 et contrôles de sécurité |
| Calculs | Somme multi-segments, arrondis et propriétés numériques non exhaustivement démontrés | Lot 5 |
| Performance | Charge, endurance et nombre de lectures MongoDB (EF-ADM-03) non démontrés | Lots de performance et revue |
| Contrats | Vérification fournisseur absente | Ne pas assimiler le succès du mock Pact à une conformité réelle |
| Horloge | X-Test-Now seul insuffisant dans le diagnostic d’expiration ; mécanisme exact non établi | Documenter la limite ; ne pas conclure à un défaut d’expiration métier |
| Reproductibilité | Commit de référence non enregistré ; intégrité de src/ et typage final non contrôlés par les dernières commandes proposées | Conserver la preuve et identifier la version si possible avant dépôt |

Les tests nominaux F9 sont tous réussis, mais cela ne prouve pas toutes les exigences d’administration, notamment les performances et lectures en base. Le statut HTTP exact pour une recherche q de plus de 50 caractères n’est pas spécifié : le succès du test correspondant ne valide pas une obligation de statut particulière. La couverture exhaustive de toutes les combinaisons de gardes et de toutes les routes n’est pas certifiée par le seul inventaire des titres. Aucun taux de couverture structurelle ou score de mutation n’est revendiqué ici.

## 6. Reproduction et livrables

Commandes utilisées pour les campagnes distinctes :

```powershell
npx vitest run --config vitest.api.cdc.config.ts tests/api --reporter=json --outputFile=lot4-api-resultats.json
npx vitest run --config vitest.integration.config.ts
npx vitest run --config vitest.contrat.config.ts
```

La campagne d’intégration exige le serveur et MongoDB démarrés en mode test. Un code de sortie non nul est attendu pour les campagnes contenant des anomalies actives ; ce n’est pas une raison de désactiver ces tests.

### Tableau 6 — Pièces à conserver dans le dépôt

| Pièce | Emplacement / nom |
|---|---|
| Tests API | `tests/api/` |
| Intégration réelle | `tests/integration/` |
| Contrats et Pact généré | `tests/contrat/` |
| Configurations Vitest | `vitest.api.cdc.config.ts`, `vitest.integration.config.ts`, `vitest.contrat.config.ts` |
| Preuve de campagne | `lot4-api-resultats.json` |
| Registre des anomalies | `docs/Lot4-registre-anomalies-G08.md` |
| Traçabilité | `docs/Lot4-matrice-tracabilite-G08.md` |
| Journal IA | `docs/journal-ia.md` (à compléter avec les entrées validées par le membre) |
| Rapport présent | `docs/Lot4-rapport-final-G08.md` |

Les chemins documentaires sont des destinations proposées ; leur présence effective dans le dépôt n’a pas été vérifiée. Les fiches individuelles restent requises par le lot 11. Le registre consolidé les complète mais ne prouve pas leur présence.

## 7. Conclusion

Le lot 4 a produit des preuves aux trois niveaux demandés : API, intégration réelle et contrats consommateurs. Les campagnes recensent 416 tests, dont 359 réussis et 57 échoués. Les résultats démontrent des écarts au cahier des charges et ne permettent pas de prononcer une conformité globale de l’application. Les anomalies restent ouvertes tant qu’une correction et une nouvelle vérification ne sont pas établies. La phase d’exécution du lot 4 est clôturée sur les preuves disponibles ; la validation administrative du dépôt reste à la charge du groupe. Les résultats alimenteront le lot 6 (tests de bout en bout) et le rapport global du lot 11.

**Références :** cahier des charges BendSkin Go v1.0, sections 2 à 4 ; énoncé INF563, lots 4 et 11 et annexes A, B, D ; rapport JSON API du 10/12/2026 ; sorties d’intégration et Pact ; registre et matrice du lot 4.
