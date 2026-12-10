# ANO-10 — Attribution multiple d’un chauffeur indisponible

## 1. Identification

| Champ | Valeur |
|---|---|
| Identifiant | ANO-10 |
| Fonctionnalité | F4 — Attribution d’un chauffeur |
| Date de détection | 10/12/2026 |
| Groupe | G08 — Lot 4 |
| Statut | Confirmée, reproduite deux fois |
| Sévérité proposée | Majeure |
| Priorité proposée | Haute |

## 2. Référentiel

Cahier des charges BendSkin Go v1.0, §2.4 : EF-ATT-01 exige notamment que le chauffeur soit disponible et non suspendu pour être éligible. EF-ATT-04 exige qu’après attribution la course soit ACCEPTEE, que le chauffeur devienne indisponible et que la date d’acceptation soit enregistrée.

EF-ATT-03 prévoit un statut 409 et le maintien à DEMANDEE en l’absence de chauffeur éligible. Cette dernière situation n’est pas démontrée séparément par le présent échec.

## 3. Environnement

- Windows, PowerShell, Vitest 3.2.7.
- Tests API en processus via `tests/helpers/api.ts`, données de démonstration réinitialisées avant le test.
- Commit de la version testée : à compléter avec `git rev-parse HEAD` sur la version effectivement testée.
- Fuseau du processus et version Node : à renseigner si nécessaire ; non confirmés par la sortie fournie.

## 4. Reproduction

Test : `tests/api/courses.api.test.ts`

Nom : `ANO-10 | API-CRS-12 | EF-ATT-01 et 03 : refuse une attribution sans chauffeur disponible`

```powershell
npx vitest run tests/api/courses.api.test.ts -t "ANO-10"
```

1. Réinitialiser les données de démonstration et authentifier le passager `pas-1`.
2. Créer une course avec départ `(4.0511, 9.7679)` et arrivée `(4.0611, 9.7779)`.
3. Appeler `POST /api/courses/:id/attribuer` avec le jeton du passager.
4. Vérifier la disponibilité du chauffeur sélectionné via `GET /api/chauffeurs/:id` : elle doit être `false`.
5. Répéter la création et l’attribution sans terminer ni annuler les courses précédentes, et vérifier qu’aucun identifiant de chauffeur n’est sélectionné deux fois.

## 5. Résultat attendu et obtenu

Attendu : chaque attribution réussie sélectionne un chauffeur éligible qui n’est pas déjà indisponible du fait d’une attribution précédente. Si aucun candidat n’est éligible, réponse 409 et course DEMANDEE.

Observé lors de la seconde exécution (10/12/2026, horodatages UTC) :

| Attribution | Identifiant de course | Chauffeur | Statut | État |
|---|---|---|---|---|
| 1 | `9d9f5ce5-ccfd-4944-8f40-abd081d4930b` | chf-1 | 200 | ACCEPTEE |
| 2 | `58a114fe-b252-4d39-87de-02484e4613a7` | chf-4 | 200 | ACCEPTEE |
| 3 | `08d31487-8467-47f1-82cb-cb42371fa9b0` | chf-4 | 200 | ACCEPTEE |

La vérification de `disponible: false` après la deuxième attribution a été franchie avec succès. La troisième attribution sélectionne pourtant le même chauffeur.

```text
Chauffeur attribué deux fois : chf-4: expected true to be false
Expected: false
Received: true
 tests/api/courses.api.test.ts:433:7
```

Bilan de la reproduction : 1 échec, 11 tests filtrés. Le même défaut a été observé lors de la première exécution d’API-CRS-12.

## 6. Oracle et technique

- Oracle : EF-ATT-01 et EF-ATT-04 du CDC v1.0.
- Mesure : écart booléen de conformité (0 conforme, 1 non conforme), tolérance 0.
- Technique : transitions d’état, séquence d’attributions et vérification des postconditions.
- Le test doit rester actif et échouer tant que le défaut subsiste.

## 7. Impact et hypothèse

Un chauffeur peut être affecté à plusieurs courses actives, compromettant la disponibilité réelle du service et la cohérence des affectations. La sévérité majeure et la priorité haute sont proposées pour cette raison, à valider par le groupe.

Hypothèse non vérifiée : le filtrage des chauffeurs indisponibles est incomplet ou contourné dans certaines conditions. Aucune cause interne n’est affirmée.

Le test API-CRS-10 (rayon géographique) reste à investiguer : les positions des autres chauffeurs de démonstration ne sont pas toutes exposées. Il n’est pas rattaché à ANO-10 sans preuve supplémentaire.

## 8. Critère de résolution

API-CRS-12 doit réussir sans modification de son oracle : aucune réattribution d’un chauffeur indisponible ; en l’absence de candidat éligible, réponse 409 et maintien de la course à DEMANDEE.
