# ANO-11 — Frais d'annulation incorrects après arrivée du chauffeur

## Identification

- Groupe : G08 — INF563, lot 4
- Date : 10/12/2026
- Statut : confirmé, reproduit deux fois
- Fonctionnalité : F6 — Annulation
- Route : `POST /api/courses/:id/annuler`
- Référence normative : cahier des charges BendSkin Go v1.0, §2.6, règle R4
- Cas de conception : F6-07 (lot 2)

## Exigence vérifiée

La règle R4 prévoit qu'une annulation par le passager dans l'état ARRIVEE entraîne des frais de 300 FCFA, quel que soit le délai depuis l'acceptation. Le chauffeur redevient disponible. Les frais sont enregistrés dans le champ `fraisAnnulation`, sans débit automatique.

## Environnement

- Windows / PowerShell ; Vitest 3.2.7
- Tests API via `tests/helpers/api.ts`, en processus, données de démonstration réinitialisées avant chaque test
- Horloge contrôlée par `X-Test-Now` pour l'attribution, l'arrivée et l'annulation
- Commit testé : à renseigner
- Fuseau du serveur : non vérifié pour cette exécution

## Étapes de reproduction

1. Réinitialiser les données de démonstration.
2. Connecter le passager `pas-1` et créer une course du point (4.0511, 9.7679) au point (4.0611, 9.7779).
3. Attribuer la course à l'instant T ; vérifier le statut 200 et l'état ACCEPTEE. Le chauffeur assigné observé est `chf-1`.
4. Connecter le chauffeur assigné, appeler `/arriver` à T + 10 secondes et vérifier le statut 200 et l'état ARRIVEE.
5. Avec le jeton du passager, appeler `/annuler` à T + 30 secondes.
6. Consulter la course via `GET /api/courses/:id` et vérifier les frais enregistrés.

## Résultats

| Propriété | Attendu | Observé |
|---|---|---|
| Statut de l'annulation | 200 | 200 |
| Statut de consultation | 200 | 200 |
| État final | ANNULEE | ANNULEE |
| fraisAnnulation | 300 FCFA | 0 FCFA |

Oracle : CDC v1.0, règle R4. Mesure d'erreur : valeur absolue de l'écart des frais, soit 300 FCFA. Tolérance : 0 FCFA. Verdict : FAIL.

La disponibilité du chauffeur après cette annulation n'a pas été vérifiée lors des exécutions en échec, car l'assertion sur les frais interrompt le test. L'absence de débit automatique n'est pas démontrée par ce test.

## Test automatisé

Fichier : `tests/api/courses.api.test.ts`

Nom : `ANO-11 | API-CRS-39 | F6-07 | R4 : annulation après arrivée`

```powershell
npx vitest run tests/api/courses.api.test.ts -t "ANO-11"
```

Sortie observée lors de la reproduction :

```text
AssertionError: expected +0 to be 300 // Object.is equality
- Expected
+ Received
- 300
+ 0
```

Assertion révélatrice : `expect(course.donnees.fraisAnnulation).toBe(frais)` dans `verifierAnnulation` (ligne 1061 au moment de la reproduction), appelée avec `frais = 300` dans API-CRS-39.

Première exécution : groupe Annulation des courses, 11 réussites et 1 échec. Reproduction ciblée : 1 échec, 43 tests filtrés. Le même écart a été observé deux fois.

## Classification

- Sévérité proposée : majeure — application incorrecte d'une règle métier financière.
- Priorité proposée : haute — perte des frais d'annulation prévus par le CDC.
- Technique de détection : table de décision F6, scénario R4 avec horloge contrôlée et vérification des postconditions persistées.
- Cause possible, non confirmée : application de la règle R2 (délai inférieur à 120 secondes) avant la prise en compte de l'état ARRIVEE. Aucune analyse interne ne permet ici de confirmer cette hypothèse.

## Critère de résolution

Le test API-CRS-39 doit réussir sans modification de son oracle : état ANNULEE et fraisAnnulation de 300 FCFA. Les autres règles d'annulation doivent rester conformes. Le test révélateur reste actif ; aucune modification de `src/` n'est effectuée.
