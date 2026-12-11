# ANO-14 — Paiement validé sans débit observé

## Identification
- Projet : BendSkin Go — G08, lot 4.
- Référence : CDC v1.0, §2.7 EF-PAI-05 et EF-PAI-07 ; §4.1, observabilité des débits. EF-PAI-03 : statuts concurrents conformes dans les exécutions observées.
- Sévérité proposée : critique ; priorité haute (risque financier).
- Environnement : Windows, Vitest 3.2.7, API en processus, mode test ; heures des journaux UTC, exécution locale Douala UTC+1 ; TZ effective du processus non vérifiée. Version/commit : à renseigner.

## Reproduction
1. Réinitialiser les données de démonstration.
2. Préparer une course terminée de 500 FCFA avec le passager de démonstration.
3. Configurer la passerelle en mode `ok`, latenceMs=3000.
4. Lire les débits et les statistiques administrateur ; conserver une copie indépendante des débits.
5. Lancer deux demandes de paiement ORANGE sur la même course avec Promise.all.
6. Relire les débits et les statistiques.

Commande : `npx vitest run tests/api/courses.api.test.ts -t "API-CRS-83"`.
Test : `tests/api/courses.api.test.ts`, API-CRS-83 (préfixe ANO-14 à ajouter).

## Oracle et résultats
Tolérance : 0 FCFA, nombre exact de débits. Oracle : CDC, non le comportement du code.

| Indicateur | Attendu | Observé lors de la seconde exécution |
|---|---|---|
| Statuts | 200 et 409 | 200 et 409 |
| Débits supplémentaires | 1 | 0 |
| Montant supplémentaire accepté | 500 | 0 selon la liste exposée |
| Chiffre d’affaires | +500 | +500 (600 → 1100) |
| Commissions | +75 | +75 (90 → 165) |
| Revenus nets chauffeur | +425 | +425 (510 → 935) |
| État de la course | PAYEE après débit réussi | PAYEE sans débit observé |

## Preuves
- 10/12/2026, 13:22:24 Douala : course `6485317d-6886-4ad5-9cd1-ca88e48f66e9`, paiement.ok, échec sur le nombre de débits (0 au lieu de 1).
- 10/12/2026, 13:27:40 Douala : course `03b2126b-6429-4103-8532-7869064fafba`, paiement.ok à 12:27:43.776 UTC ; résultat HTTP 200 PAYEE et HTTP 409 ; listes avant et après vides ; lecture indépendante finale `{ "mode": "ok", "latenceMs": 3000, "debits": [] }`. Échec ligne 3085 du helper, appel ligne 3376 lors de cette exécution.
- Reproductibilité : 2/2.

## Analyse et limites
Technique : comparaison avant/après, oracle numérique, appels parallèles. La copie indépendante exclut une mutation de la référence initiale comme explication de ce résultat. L'API de test ne signale aucun débit alors que les statistiques enregistrent un paiement. Il n'est pas possible de distinguer une défaillance réelle du débit simulé d'une défaillance de son observabilité, ni de prouver le chevauchement effectif des traitements. L'invariant des écritures internes n'est pas directement observé. La latence et la concurrence ne sont pas isolées. ANO-12 présente un symptôme comptable voisin ; cause commune possible, non établie. Conserver le test actif et ses assertions.
