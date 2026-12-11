# ANO-06 — Acceptation de numéros de téléphone trop courts

## 1. Identification

| Rubrique | Valeur |
|---|---|
| Identifiant | ANO-06 |
| Projet | BendSkin Go |
| Groupe | G08 |
| Lot | Lot 4 — API et intégration |
| Fonctionnalité | F2 — Comptes et authentification |
| Date de détection | 09/12/2026 |
| Responsable | Kamga |
| Statut | Confirmée et reproductible |
| Sévérité proposée | Majeure |
| Priorité proposée | Haute |

## 2. Exigences violées

Référence : cahier des charges BendSkin Go v1.0, page 3.

- EF-CHF-02 : le téléphone doit être constitué de l'indicatif +237 suivi exactement de neuf chiffres, dont le premier est 6 ou 2, sans espace.
- EF-AUT-01 : l'inscription d'un passager applique les règles EF-CHF-01 à EF-CHF-03. Une inscription comportant des données invalides doit retourner HTTP 400.

## 3. Environnement

| Élément | Valeur |
|---|---|
| Commit de référence (HEAD) | 1aaf64e |
| Branche | feat_lot4_kamga |
| Système | Windows |
| Node.js | 24.13.1 |
| npm | 11.8.0 |
| Vitest | 3.2.7 |
| Mode de test | API en processus |
| Stockage | Mémoire |
| TEST_MODE | 1 |
| Fuseau de test | UTC |

Les tests d'authentification ont été ajoutés localement après le commit de référence.

## 4. Description du défaut

L'API d'inscription des passagers accepte certains numéros de téléphone contenant seulement huit chiffres après l'indicatif +237.

Le défaut a été observé sur trois numéros distincts, dont deux commencent par 6 et un commence par 2.

Cette acceptation est contraire à l'exigence EF-CHF-02, qui impose exactement neuf chiffres.

## 5. Étapes de reproduction

Route : POST /api/auth/inscription.

Corps de requête :

```json
{
  "nom": "Marie Kamga",
  "telephone": "+23769812341",
  "motDePasse": "Test2026!"
}
```

Précondition : réinitialiser les données de test.

Commande de reproduction ciblée :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "API-AUT-21"
```

Commande de reproduction de l'ensemble des tests révélateurs après leur renommage :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "ANO-06"
```

## 6. Résultat attendu

L'inscription doit être refusée avec le statut HTTP 400, car le téléphone contient huit chiffres au lieu de neuf après l'indicatif +237.

Aucun compte ne devrait être créé à partir de ces données invalides.

## 7. Résultat observé

L'API retourne HTTP 201 pour les trois numéros invalides testés.

Message d'échec Vitest :

```text
AssertionError: expected 201 to be 400

Expected: 400
Received: 201
```

Le corps de la réponse HTTP 201 et la persistance effective du compte n'ont pas été vérifiés lors de cette campagne.

## 8. Résultats des tests

| Test | Téléphone | Chiffres après +237 | Attendu | Observé | Verdict |
|---|---|---:|---:|---:|---|
| API-AUT-21 | +23769812341 | 8 | 400 | 201 | FAIL |
| API-AUT-22 | +2376981234100 | 10 | 400 | 400 | PASS |
| API-AUT-33 | +2376981234 | 7 | 400 | 400 | PASS |
| API-AUT-34 | +23769812342 | 8 | 400 | 201 | FAIL |
| API-AUT-35 | +23723312341 | 8 | 400 | 201 | FAIL |
| API-AUT-36 | +237233123410 | 9 | 201 | 201 | PASS |

## 9. Oracle et techniques de test

Oracle : exigences EF-CHF-02 et EF-AUT-01 du cahier des charges v1.0.

Mesure d'erreur : comparaison exacte du statut HTTP attendu et observé.

Tolérance : aucune différence de statut n'est autorisée.

Techniques utilisées :

- Analyse des valeurs limites autour de neuf chiffres.
- Partitionnement en classes d'équivalence.
- Variation contrôlée du champ téléphone.
- Reproduction ciblée de l'échec initial.

## 10. Tests automatisés associés

Fichier : tests/api/auth.api.test.ts.

- ANO-06 | API-AUT-21
- ANO-06 | API-AUT-34
- ANO-06 | API-AUT-35

Ces tests doivent être conservés en échec tant que le défaut n'est pas corrigé.

## 11. Reproductibilité

| Campagne | Heure | Résultat |
|---|---|---|
| Validation des champs | 12:50:09 | 21 réussites, 1 échec, 10 tests filtrés |
| Reproduction API-AUT-21 | 12:56:57 | 1 échec, 35 tests filtrés |
| Diagnostic de longueur | 12:57:27 | 2 réussites, 2 échecs, 32 tests filtrés |

Date : 09/12/2026.

L'échec initial est reproductible. Les scénarios complémentaires confirment l'acceptation incorrecte de numéros à huit chiffres pour les deux préfixes étudiés.

## 12. Impact

L'application signale la réussite d'inscriptions comportant des numéros non conformes.

Ce défaut présente un risque pour :

- L'intégrité des données des utilisateurs.
- La fiabilité des identifiants téléphoniques.
- Les fonctionnalités dépendant de ces identifiants.

Ces conséquences constituent des risques potentiels et non des défaillances supplémentaires démontrées.

La sévérité majeure et la priorité haute sont proposées sous réserve de validation avec la matrice des risques du lot 1.

## 13. Hypothèse de cause

La validation du téléphone pourrait autoriser une longueur de huit à neuf chiffres au lieu d'imposer exactement neuf chiffres après l'indicatif +237.

Cette hypothèse n'est pas confirmée par une analyse de l'implémentation.

La présence du même défaut dans l'inscription des chauffeurs reste à vérifier.

Aucune modification de src/ n'a été réalisée dans le cadre de ces tests.