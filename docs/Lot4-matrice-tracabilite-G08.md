# Lot 4 — Matrice de traçabilité — G08

CDC v1.0, annexe B de l’énoncé, risques du lot 1 et rapport JSON du 10/12/2026. Les références abrégées CHF/AUT/EST/CRS/ADM désignent les tests API correspondants dans tests/api ; INT désigne les tests d’intégration. Les risques abrégés après RIS- sont ceux du lot 1. « — » signifie aucun risque explicitement associé ou aucune preuve disponible, selon la colonne. Les liens sont établis par rapprochement des clauses et des titres de tests, non par inspection exhaustive des assertions. Les résultats partiels ne valent pas conformité intégrale.

## Tableau 1 — Exigences, risques, tests et anomalies

| Exigence | Risque | Technique | Tests | Résultat | Anomalie | Limite / remarque |
|---|---|---|---|---|---|---|
| EF-CHF-01 | RIS-14,18 | Classes, limites | CHF-01,05–24 | Échec | ANO-05 |  |
| EF-CHF-02 | RIS-14 | Classes, limites | CHF-25–40 | Échec | ANO-06 |  |
| EF-CHF-03 | RIS-14 | Classes, limites | CHF-41–48 | Succès | — |  |
| EF-CHF-04 | RIS-14 | Classes | CHF-49–60 | Succès | — |  |
| EF-CHF-05 | RIS-14 | Classes, limites | CHF-61–78 | Échec | ANO-08 |  |
| EF-CHF-06 | RIS-13,14 | Limites temporelles | CHF-79–94,133–134,139–141 | Échec | ANO-09 | Horloge processus maîtrisée pour 139–141. |
| EF-CHF-07 | RIS-14 | Limites | CHF-95–104,135–138 | Succès | — |  |
| EF-CHF-08 | RIS-14 | Limites GPS | CHF-105–127 | Succès | — |  |
| EF-CHF-09 | — | Erreurs multiples | CHF-128–129 | Succès | — | Statuts et agrégation vérifiés sur ces cas. |
| EF-CHF-10 | — | Classes par rôle | CHF-130–132 | Succès | — |  |
| EF-CHF-11 | — | État initial | CHF-02–04 | Partiel | — | Suspension et avertissements non directement observés. |
| EF-AUT-01 | RIS-18 | Classes, limites, séquence | AUT-01–42,65–69 | Échec | ANO-05,06 |  |
| EF-AUT-02 | — | Classes, séquence | AUT-43–50,69 | Succès | — |  |
| EF-AUT-03 | RIS-03,10 | Droits, classes, limites | AUT-51–64; CRS-02–03,07–08,16–19; ADM-02–05,12–15 | Échec | ANO-07 | Exemples représentatifs, autres routes testées également. |
| EF-AUT-04 | RIS-10 | Limites temporelles | AUT-62–64 | Succès | — | Horloge Date et X-Test-Now alignées. |
| EF-TAR-01 | RIS-08 | Métamorphique, oracle | EST-04,07,37,82–85 | Échec | ANO-04 |  |
| EF-TAR-02 | RIS-08 | Oracle, limites | EST-07,24–37,82–85 | Échec | ANO-04 | Distance nulle non numérique dans certains cas. |
| EF-TAR-03 | RIS-02 | Limites | EST-24–34 | Échec | ANO-01 |  |
| EF-TAR-04 | RIS-02 | Limites | EST-38–53 | Échec | ANO-02 |  |
| EF-TAR-05 | RIS-02 | Oracle tarif | EST-08,38–53 | Partiel | ANO-02 | Écart de sous-total induit par le calcul des minutes ; formule isolée non incriminée. |
| EF-TAR-06 | RIS-02,13 | Limites temporelles | EST-54–74 | Échec | ANO-03 |  |
| EF-TAR-07 | RIS-02 | Oracle, arrondi | EST-05,75–79,82–85 | Échec | ANO-04 | Écart de montant en aval ; arrondi isolé non incriminé. |
| EF-TAR-08 | — | Classes, limites | EST-09–22,35–36 | Succès | — |  |
| EF-TAR-09 | — | Contrat de réponse | EST-06,84–85; Pact POST estimation | Échec | ANO-04 | Valeurs nulles au lieu des résultats numériques attendus. |
| EF-ATT-01 | RIS-07 | Séquence, métamorphique | CRS-06,10–12,79 | Échec | ANO-10,13,15 | Toutes les combinaisons d’éligibilité non isolées. |
| EF-ATT-02 | — | Choix nominal | CRS-06,11 | Partiel | — | Départ exact testé ; départage lexicographique non démontré. |
| EF-ATT-03 | — | Cas sans candidat | CRS-10,12 | Partiel | ANO-10,15 (associées) | Le 409 en absence certaine de candidat n’est pas établi par ces échecs. |
| EF-ATT-04 | — | Transition, état observable | CRS-06,12 | Partiel | ANO-10 (associée) | Indisponibilité observée, mais exclusion ultérieure défaillante. |
| F5 §2.5 | RIS-05 | Transitions, acteurs | CRS-01–09,21–32,41–44,45–73 | Partiel | ANO-11,12 (associées) | Transitions nominales et gardes testées ; exhaustivité non démontrée. |
| EF-CYC-01 | RIS-05 | Transitions interdites | CRS-44,52,68 | Succès partiel | — | Pas toutes les transitions sortantes testées. |
| EF-CYC-02 | RIS-03 | Droits par rôle | AUT-57–61; CRS-13–20 | Échec | ANO-07 |  |
| F6 R1 | RIS-09 | Table de décision, limites | CRS-33 | Succès | — |  |
| F6 R2 | RIS-09 | Table de décision, limites | CRS-34–35 | Succès | — |  |
| F6 R3 | RIS-09 | Table de décision, limites | CRS-36–38,87 | Succès | — |  |
| F6 R4 | RIS-09 | Table de décision, limites | CRS-39 | Échec | ANO-11 |  |
| F6 R5 | RIS-09 | Table de décision, limites | CRS-40,77–79,88 | Échec | ANO-13 |  |
| EF-PAI-01 | RIS-08 | Parcours nominal | CRS-23; INT-01 | Partiel | — | Traces invalides et somme multi-segments sans arrondi intermédiaire non démontrées. |
| EF-PAI-02 | RIS-02 | Oracle nominal | CRS-23; INT-01 | Partiel | ANO-01–04 (risque associé) | Pas de preuve que tous les défauts F3 se reproduisent en F7. |
| EF-PAI-03 | RIS-01 | Concurrence, classes | CRS-47–48,52–53,82–83; INT-04 | Succès | — |  |
| EF-PAI-04 | RIS-04 | Simulation de délai | CRS-50,89; INT-02–03 | Partiel | ANO-12 (associée) | Traitement du dépassement défaillant ; durée d’attente seule non établie comme violation. |
| EF-PAI-05 | RIS-06 | Oracle, comptabilité | CRS-45–46,80–81,89; INT-01–02 | Partiel | — | Succès nominal ; arrondis de demi-unité non démontrés ici. |
| EF-PAI-06 | RIS-04 | Injection de panne | CRS-49–51,84–86; INT-03 | Échec | ANO-12 |  |
| EF-PAI-07 | RIS-06 | Invariant observable | CRS-80–86,89; INT-01–04 | Échec | ANO-12 | Incohérence entre débits observés et statistiques ; écritures internes non inspectées. |
| EF-NOT-01 | RIS-17 | Classes, limites, transitions | CRS-57–73 | Succès | — |  |
| EF-NOT-02 | RIS-17 | Séquence, oracle | CRS-74–76 | Succès | — |  |
| EF-NOT-03 | RIS-11 | Interface | — | Non évalué | — | Lot 6 / sécurité. |
| EF-ADM-01 | — | Classes, filtres, droits | ADM-01–10,18–24 | Succès partiel | — | Le statut exact pour q > 50 est non spécifié. |
| EF-ADM-02 | RIS-16 | Oracle, agrégation | ADM-11–17 | Succès partiel | — | Volumes importants non démontrés ; ANO-12 affecte les données en amont. |
| EF-ADM-03 | RIS-20 | Mesure des lectures | — | Non évalué | — | Profilage / inspection. |
| ENF-PERF-01 | RIS-15 | Charge k6 | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-PERF-02 | RIS-20 | 10 000 courses | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-PERF-03 | RIS-19 | Endurance 30 min | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-PERF-04 | — | Mesures ciblées | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-SEC-02 | — | Revue configuration et code | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-SEC-03 | RIS-11 | Interface / sécurité | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-SEC-04 | — | Audit dépendances hors campagne API | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-CONF-01 | RIS-12 | Audit des journaux | — | Non évalué | — | Hors preuve de cette campagne. |
| ENF-SEC-01 | RIS-03 | Droits | AUT-60; CRS-16–17 | Échec | ANO-07 |  |
| ENF-ROB-01 | RIS-04 | Injection de panne | CRS-50,85; INT-03 | Échec | ANO-12 |  |
| ENF-HOR-01 | RIS-13 | Limites temporelles | EST-54–74; CHF-133–141 | Échec | ANO-03,09 |  |
| §4.1 X-Test-Now | RIS-13 (associé) | Diagnostic horloge | AUT-62–64 (première version) | À documenter | — | Écart de contrôlabilité observé avant simulation Date ; pas de nouvelle ANO qualifiée. |

## Tableau 2 — Résultats API vérifiés dans le JSON

| Fichier | Total | PASS | FAIL |
|---|---:|---:|---:|
| admin.api.test.ts | 24 | 24 | 0 |
| auth.api.test.ts | 69 | 60 | 9 |
| chauffeurs.api.test.ts | 141 | 130 | 11 |
| courses.api.test.ts | 91 | 83 | 8 |
| estimation.api.test.ts | 85 | 57 | 28 |
| Total | 410 | 354 | 56 |

Intégration : 3 PASS / 1 FAIL (ANO-12) ; Pact consommateur : 2 PASS, vérification fournisseur non réalisée. Résultats issus de campagnes distinctes. Total lot 4 : 416 tests, 359 PASS, 57 FAIL. ANO-14 requalifiée, non comptée comme défaut indépendant.

## Tableau 3 — Index exhaustif des tests API échoués

| Anomalie | Test | Verdict |
|---|---|---|
| ANO-01 | API-EST-28 | FAIL |
| ANO-01 | API-EST-31 | FAIL |
| ANO-01 | API-EST-34 | FAIL |
| ANO-02 | API-EST-40 | FAIL |
| ANO-02 | API-EST-41 | FAIL |
| ANO-02 | API-EST-42 | FAIL |
| ANO-02 | API-EST-43 | FAIL |
| ANO-02 | API-EST-44 | FAIL |
| ANO-02 | API-EST-45 | FAIL |
| ANO-02 | API-EST-46 | FAIL |
| ANO-02 | API-EST-47 | FAIL |
| ANO-02 | API-EST-48 | FAIL |
| ANO-02 | API-EST-49 | FAIL |
| ANO-02 | API-EST-50 | FAIL |
| ANO-03 | API-EST-55 | FAIL |
| ANO-03 | API-EST-56 | FAIL |
| ANO-03 | API-EST-61 | FAIL |
| ANO-03 | API-EST-62 | FAIL |
| ANO-03 | API-EST-65 | FAIL |
| ANO-03 | API-EST-67 | FAIL |
| ANO-03 | API-EST-68 | FAIL |
| ANO-03 | API-EST-69 | FAIL |
| ANO-03 | API-EST-70 | FAIL |
| ANO-03 | API-EST-72 | FAIL |
| ANO-03 | API-EST-73 | FAIL |
| ANO-04 | API-EST-75 | FAIL |
| ANO-04 | API-EST-84 | FAIL |
| ANO-04 | API-EST-85 | FAIL |
| ANO-05 | API-AUT-02 | FAIL |
| ANO-05 | API-AUT-04 | FAIL |
| ANO-05 | API-AUT-07 | FAIL |
| ANO-05 | API-AUT-09 | FAIL |
| ANO-05 | API-AUT-10 | FAIL |
| ANO-05 | API-CHF-01 | FAIL |
| ANO-05 | API-CHF-12 | FAIL |
| ANO-05 | API-CHF-13 | FAIL |
| ANO-05 | API-CHF-15 | FAIL |
| ANO-06 | API-AUT-21 | FAIL |
| ANO-06 | API-AUT-34 | FAIL |
| ANO-06 | API-AUT-35 | FAIL |
| ANO-06 | API-CHF-27 | FAIL |
| ANO-07 | API-AUT-60 | FAIL |
| ANO-07 | API-CRS-16 | FAIL |
| ANO-07 | API-CRS-17 | FAIL |
| ANO-08 | API-CHF-69 | FAIL |
| ANO-08 | API-CHF-73 | FAIL |
| ANO-09 | API-CHF-133 | FAIL |
| ANO-09 | API-CHF-139 | FAIL |
| ANO-09 | API-CHF-81 | FAIL |
| ANO-09 | API-CHF-92 | FAIL |
| ANO-10 | API-CRS-12 | FAIL |
| ANO-11 | API-CRS-39 | FAIL |
| ANO-12 | API-CRS-50 | FAIL |
| ANO-12 | API-CRS-85 | FAIL |
| ANO-13 | API-CRS-79 | FAIL |
| ANO-15 | API-CRS-10 | FAIL |

## Limites

Le taux de réussite n’est pas un taux de couverture. Les exigences non fonctionnelles et d’interface seront complétées dans les lots concernés. Le commit testé reste à renseigner ; la matrice n’établit pas l’absence de faux positifs ni de causes communes. Le lot 4 ne remplace pas la matrice globale du projet (lot 11).
