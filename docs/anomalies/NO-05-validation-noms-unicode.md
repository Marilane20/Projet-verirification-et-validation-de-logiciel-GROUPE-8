# ANO-05 — Rejet de noms valides contenant des caractères Unicode

## 1. Identification

| Rubrique | Valeur |
|---|---|
| Identifiant | ANO-05 |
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

- EF-CHF-01 : le nom contient entre 2 et 50 caractères, commence par une lettre et accepte les lettres Unicode, les espaces, les tirets et les apostrophes.
- EF-AUT-01 : l'inscription d'un passager respecte les règles EF-CHF-01 à 03 et retourne le statut HTTP 201 lorsque les données sont valides.

Le cahier des charges cite explicitement « Paul Ngô » et « Hervé N'Diaye » comme exemples de noms valides.

## 3. Environnement

| Élément | Valeur |
|---|---|
| Commit de référence (HEAD) | 1aaf64e |
| Branche | feat_lot4_kamga |
| Système | Windows |
| Node.js | 24.13.1 |
| npm | 11.8.0 |
| Vitest | 3.2.7 |
| Mode | API en processus |
| Stockage | Mémoire |
| TEST_MODE | 1 |
| Fuseau de test | UTC |

Les tests d'authentification ont été ajoutés localement après le commit de référence.

## 4. Description

L'API d'inscription des passagers rejette certains noms contenant des lettres accentuées ou une cédille, alors que ces caractères sont autorisés par le cahier des charges.

Les caractères é, ô et ç ont été testés et rejetés.

Les noms utilisant uniquement des lettres ASCII, des espaces, des tirets ou une apostrophe ont été acceptés dans les scénarios étudiés.

## 5. Étapes de reproduction

Route : POST /api/auth/inscription.

Corps de requête :

```json
{
  "nom": "Hervé Ndiaye",
  "telephone": "+237698123410",
  "motDePasse": "Test2026!"
}
```

La base de test doit être réinitialisée avant l'exécution.

Commande :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "API-AUT-07"
```

Pour reproduire l'ensemble des tests associés après leur renommage :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "ANO-05"
```

## 6. Résultat attendu

Statut HTTP 201 et création d'un compte passager conforme.

Le nom fourni respecte les contraintes d'EF-CHF-01.

Le téléphone et le mot de passe respectent également les exigences EF-CHF-02 et EF-CHF-03.

## 7. Résultat observé

Statut HTTP 400.

```json
{
  "erreur": "données invalides",
  "erreurs": {
    "nom": "nom invalide"
  }
}
```

Le message d'erreur a été observé pour les tests API-AUT-07, API-AUT-09 et API-AUT-10.

## 8. Résultats des tests

| Test | Nom | Attendu | Observé | Verdict |
|---|---|---:|---:|---|
| API-AUT-01 | Marie Kamga | 201 | 201 | PASS |
| API-AUT-02 | Hervé Ngô | 201 | 400 | FAIL |
| API-AUT-03 | Jean-Paul | 201 | 201 | PASS |
| API-AUT-04 | Hervé N'Diaye | 201 | 400 | FAIL |
| API-AUT-05 | Marie Kamga | 201 | 201 | PASS |
| API-AUT-06 | Herve Ndiaye | 201 | 201 | PASS |
| API-AUT-07 | Hervé Ndiaye | 201 | 400 | FAIL |
| API-AUT-08 | Herve N'Diaye | 201 | 201 | PASS |
| API-AUT-09 | Paul Ngô | 201 | 400 | FAIL |
| API-AUT-10 | François | 201 | 400 | FAIL |

## 9. Oracle et techniques de test

Oracle : statut HTTP 201 imposé par EF-AUT-01 pour des données valides.

Mesure d'erreur : comparaison exacte du statut HTTP attendu et observé.

Tolérance : aucune différence de statut n'est autorisée.

Techniques :

- Partitionnement en classes d'équivalence.
- Variation contrôlée d'un facteur.
- Comparaison avec un scénario témoin.
- Reproduction ciblée des échecs.

## 10. Tests automatisés associés

Fichier : tests/api/auth.api.test.ts.

- ANO-05 | API-AUT-02
- ANO-05 | API-AUT-04
- ANO-05 | API-AUT-07
- ANO-05 | API-AUT-09
- ANO-05 | API-AUT-10

## 11. Reproductibilité

| Campagne | Heure | Résultat |
|---|---|---|
| Inscription valide | 11:43:11 | 2 échecs, 3 réussites |
| Reproduction ciblée | 12:20:07 | 2 échecs, 8 tests filtrés |
| Diagnostic des caractères | 12:32:58 | 3 échecs, 2 réussites, 5 tests filtrés |

Date : 09/12/2026.

Les deux échecs initiaux ont été reproduits lors d'une campagne ciblée. Les trois tests complémentaires en échec présentent un message de validation incorrecte du champ nom.

## 12. Impact

Des utilisateurs possédant un nom valide contenant certains caractères Unicode peuvent être empêchés de créer un compte passager.

Cette restriction est particulièrement importante dans un contexte francophone où les caractères accentués sont courants.

La sévérité majeure et la priorité haute sont proposées, sous réserve de validation avec la matrice des risques du lot 1.

## 13. Hypothèse de cause

Une validation limitée aux lettres ASCII pourrait expliquer le rejet des caractères accentués.

La cause technique exacte n'est pas confirmée.

L'inscription des chauffeurs n'a pas encore été testée dans le cadre de cette anomalie. Il n'est donc pas établi que cette fonctionnalité présente le même défaut.

Aucune modification de src/ n'est nécessaire pour conserver les tests révélateurs.