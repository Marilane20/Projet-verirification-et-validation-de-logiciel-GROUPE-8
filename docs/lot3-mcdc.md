# Lot 3 — Justification MC/DC (F4 / EF-ATT-01)

## 1. Référence (oracle CDC)

D’après le CDC BendSkin Go v1.0 (EF-ATT-01) :

> Un chauffeur est éligible s’il est **disponible**, **non suspendu**, **à 3 km ou moins** du point de départ, et si (**sa note moyenne est ≥ 4,0** OU **il a effectué moins de 10 courses**).

L’oracle des tests est cette exigence du CDC (et non le comportement observé du code).

## 2. Conditions atomiques

- **A** : chauffeur disponible (`disponible = true`)
- **B** : chauffeur non suspendu (`suspendu = false`)
- **C** : chauffeur proche du départ (`distance <= 3 km`)
- **D** : note moyenne >= 4,0 (chauffeur bien noté)
- **E** : nombre de courses < 10 (nouveau chauffeur)

Expression de décision (CDC) :

`Elig = A ∧ B ∧ C ∧ (D ∨ E)`

Remarque : dans le code actuel, l’expression est implémentée sans parenthèses autour de `(D ∨ E)`, ce qui peut produire un comportement différent de l’oracle CDC. Les tests MC/DC sont conçus par rapport au CDC.

## 3. Table de vérité (32 combinaisons)

`D ∨ E` est faux uniquement quand `D=F` et `E=F`.  
`Elig` est vrai uniquement quand `A=B=C=V` et `(D ∨ E)=V`.

| # | A dispo | B non suspendu | C proche | D note>=4.0 | E <10 courses | D∨E | Elig (CDC) | Test associé |
|---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| 1  | F | F | F | F | F | F | F |  |
| 2  | F | F | F | F | V | V | F |  |
| 3  | F | F | F | V | F | V | F |  |
| 4  | F | F | F | V | V | V | F |  |
| 5  | F | F | V | F | F | F | F |  |
| 6  | F | F | V | F | V | V | F |  |
| 7  | F | F | V | V | F | V | F |  |
| 8  | F | F | V | V | V | V | F |  |
| 9  | F | V | F | F | F | F | F |  |
| 10 | F | V | F | F | V | V | F |  |
| 11 | F | V | F | V | F | V | F |  |
| 12 | F | V | F | V | V | V | F |  |
| 13 | F | V | V | F | F | F | F |  |
| 14 | F | V | V | F | V | V | F |  |
| 15 | F | V | V | V | F | V | F |  |
| 16 | F | V | V | V | V | V | F |  |
| 17 | V | F | F | F | F | F | F |  |
| 18 | V | F | F | F | V | V | F |  |
| 19 | V | F | F | V | F | V | F |  |
| 20 | V | F | F | V | V | V | F |  |
| 21 | V | F | V | F | F | F | F |  |
| 22 | V | F | V | F | V | V | F |  |
| 23 | V | F | V | V | F | V | F |  |
| 24 | V | F | V | V | V | V | F |  |
| 25 | V | V | F | F | F | F | F |  |
| 26 | V | V | F | F | V | V | F |  |
| 27 | V | V | F | V | F | V | F |  |
| 28 | V | V | F | V | V | V | F |  |
| 29 | V | V | V | F | F | F | F | MC/DC-5 |
| 30 | V | V | V | F | V | V | V | MC/DC-6 |
| 31 | V | V | V | V | F | V | V | MC/DC-1 |
| 32 | V | V | V | V | V | V | V | (redondant) |

## 4. Jeu MC/DC minimal retenu (6 cas)

Le critère MC/DC demande de montrer que chaque condition atomique peut influencer indépendamment la décision.

| Test | A | B | C | D | E | Attendu CDC | Indépendance démontrée |
|---|:---:|:---:|:---:|:---:|:---:|:---:|---|
| MC/DC-1 | V | V | V | V | F | V | Cas de référence |
| MC/DC-2 | F | V | V | V | F | F | A (paire avec MC/DC-1) |
| MC/DC-3 | V | F | V | V | F | F | B (paire avec MC/DC-1) |
| MC/DC-4 | V | V | F | V | F | F | C (paire avec MC/DC-1) |
| MC/DC-5 | V | V | V | F | F | F | D (paire avec MC/DC-1) |
| MC/DC-6 | V | V | V | F | V | V | E (paire avec MC/DC-5) |

### Justification

- **A** : MC/DC-1 vs MC/DC-2, seule A change (`V -> F`), sortie `V -> F`.
- **B** : MC/DC-1 vs MC/DC-3, seule B change (`V -> F`), sortie `V -> F`.
- **C** : MC/DC-1 vs MC/DC-4, seule C change (`V -> F`), sortie `V -> F`.
- **D** : MC/DC-1 vs MC/DC-5, seule D change (`V -> F`) avec `E=F` fixé, sortie `V -> F`.
- **E** : MC/DC-5 vs MC/DC-6, seule E change (`F -> V`) avec `D=F` fixé, sortie `F -> V`.

Ces 6 cas suffisent pour démontrer l’indépendance de A, B, C, D et E (au lieu des 32 combinaisons complètes).

## 5. Implémentation dans les tests

Fichier : `tests/unit/eligibilite.mcdc.test.ts`

- Données fixes : `depart = (4.0511, 9.7679)`.
- Point proche : même position que le départ (distance 0 m).
- Point loin : `(4.1, 9.7679)` (> 3 km).
- Oracle : résultat booléen attendu selon le CDC (égalité stricte, tolérance nulle).
- Technique : test paramétré `test.each`.

Cas implémentés :
- **MC/DC-1** : disponible, non suspendu, proche, note 4.5, 20 courses -> éligible.
- **MC/DC-2** : indisponible (A=F) -> non éligible.
- **MC/DC-3** : suspendu (B=F) -> non éligible.
- **MC/DC-4** : trop loin (C=F) -> non éligible.
- **MC/DC-5** : mauvaise note et pas nouveau (D=F, E=F) -> non éligible.
- **MC/DC-6** : nouveau chauffeur (E=V) avec mauvaise note absente/faible contexte D=F -> éligible.

## 6. Complément (tests d’anomalie)

Fichier : `tests/unit/ANO-eligibilite.mcdc.test.ts` (préfixe `ANO-`, échecs attendus sur la version actuelle).

Deux cas supplémentaires ciblent un défaut probable d’implémentation de la règle EF-ATT-01 :

- **ANO-MC/DC-7** : `A=V,B=V,C=F,D=F,E=V` (nouveau mais trop loin) -> attendu CDC `F`.
- **ANO-MC/DC-8** : `A=V,B=F,C=V,D=F,E=V` (nouveau mais suspendu) -> attendu CDC `F`.

Ces cas ne remplacent pas le jeu MC/DC minimal ; ils servent à révéler une anomalie de priorité logique (`&&` / `||`) dans `estEligible`.
