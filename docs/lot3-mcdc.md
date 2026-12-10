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


## 7. Rapports d'anomalie (Annexe A)

### ANO-01 — Éligibilité acceptée à tort pour un nouveau chauffeur non conforme

**Identifiant et titre**  
ANO-01 : un chauffeur “nouveau” (< 10 courses) est considéré éligible même s’il est trop loin ou suspendu

**Exigence violée**  
EF-ATT-01 (CDC v1.0) — attribution / éligibilité chauffeur

**Environnement**
- Projet : BendSkin Go (Groupe 8)
- Branche/commit : lot3 / 740cef5
- Mode : tests unitaires (Vitest), exécution locale Node.js
- OS : Windows
- Date de constat : 2026-12-10

**Étapes de reproduction**
1. Exécuter : 
pm run test:ano -- tests/unit/ANO-eligibilite.mcdc.test.ts
2. Observer les cas MC/DC-7 et MC/DC-8.

Données (résumé) :
- Départ : { lat: 4.0511, lon: 9.7679 }
- MC/DC-7 : chauffeur disponible, non suspendu, trop loin (>3 km), note absente, 
bCourses=5
- MC/DC-8 : chauffeur disponible, suspendu, proche, note absente, 
bCourses=5

**Résultat attendu / obtenu**  
Oracle (CDC EF-ATT-01) : éligible = disponible ET non suspendu ET à 3 km ou moins ET (note moyenne >= 4,0 OU moins de 10 courses). Tolérance : aucune (booléen).
- MC/DC-7 (nouveau mais trop loin) : attendu alse / obtenu 	rue
- MC/DC-8 (nouveau mais suspendu) : attendu alse / obtenu 	rue

**Test qui le démontre**
- 	ests/unit/ANO-eligibilite.mcdc.test.ts
  - ANO - EF-ATT-01 éligibilité chauffeur (défauts révélés) > ANO-MC/DC-7 ...
  - ANO - EF-ATT-01 éligibilité chauffeur (défauts révélés) > ANO-MC/DC-8 ...

**Sévérité et priorité**
- Sévérité : Majeure
- Priorité : Haute  
Justification : un chauffeur non conforme (trop éloigné ou suspendu) peut être attribué, ce qui viole une règle métier explicite.

**Technique qui l’a révélé**  
MC/DC (table de vérité + jeu minimal) sur la condition d’éligibilité, complété par 2 cas d’anomalie ciblés.

**Hypothèse de cause**  
Dans src/domain/regles.ts, estEligible utilise c.disponible && !c.suspendu && proche && bienNote || nouveau ; la priorité de && sur || fait que 
ouveau peut rendre la condition vraie même si d’autres contraintes échouent.

---

### ANO-02 — Calcul des minutes d’attente incorrect (mélange secondes/minutes)

**Identifiant et titre**  
ANO-02 : minutesAttente calcule des minutes d’attente erronées à partir de secondes

**Exigence violée**  
EF-TAR-04 (CDC v1.0) — minutes d’attente facturables

**Environnement**
- Projet : BendSkin Go (Groupe 8)
- Branche/commit : lot3 / 740cef5
- Mode : tests unitaires (Vitest), exécution locale Node.js
- OS : Windows
- Date de constat : 2026-12-10

**Étapes de reproduction**
1. Exécuter : 
pm run test:ano -- tests/unit/ANO-tarif.cdc.test.ts
2. Observer les cas ANO minutesAttente ...

Données (CDC) : 180 s (franchise), 181 s (1re minute entamée), 240 s (fin minute 1), 241 s (2e minute entamée).

**Résultat attendu / obtenu**  
Oracle (CDC EF-TAR-04) : 0 si attente <= 180 s ; sinon ceil((attente - 180) / 60). Tolérance : aucune (entier).

| Entrée (s) | Attendu | Obtenu |
|---:|---:|---:|
| 180 | 0 | 177 |
| 181 | 1 | 178 |
| 240 | 1 | 237 |
| 241 | 2 | 238 |

Impact observé : 2900m, 240s, jour -> attendu 625 FCFA, obtenu 6525 FCFA.

**Test qui le démontre**
- 	ests/unit/ANO-tarif.cdc.test.ts
  - ANO minutesAttente ...
  - 'ANO 2900m, 240s, jour -> 625 FCFA'

**Sévérité et priorité**
- Sévérité : Critique (impact financier direct)
- Priorité : Haute  
Justification : montant facturé faux dès que l’attente dépasse la franchise, avec surcoût important.

**Technique qui l’a révélé**  
Tests unitaires paramétrés (valeurs limites / cas de référence CDC).

**Hypothèse de cause**  
Dans src/domain/tarif.ts, minutesAttente compare/soustrait des secondes avec ATTENTE_GRATUITE_S / 60 (minutes), mélangeant les unités.

---

### ANO-03 — Calcul des tranches kilométriques incorrect sur les multiples exacts

**Identifiant et titre**  
ANO-03 : 	ranchesKm compte une tranche en trop sur les distances multiples exacts (après le 1er km)

**Exigence violée**  
EF-TAR-03 (CDC v1.0) — tranches de distance

**Environnement**
- Projet : BendSkin Go (Groupe 8)
- Branche/commit : lot3 / 740cef5
- Mode : tests unitaires (Vitest), exécution locale Node.js
- OS : Windows
- Date de constat : 2026-12-10

**Étapes de reproduction**
1. Exécuter : 
pm run test:ano -- tests/unit/ANO-tarif.cdc.test.ts
2. Observer les cas ANO tranchesKm ... et ANO 2000m, 0s, jour ...

Données : 1500 m (fin tranche 1), 2000 m (fin tranche 2).

**Résultat attendu / obtenu**  
Oracle (CDC EF-TAR-03) : 0 si distance <= 1000 m ; sinon ceil((distance - 1000) / 500). Tolérance : aucune.

| Distance (m) | Attendu | Obtenu |
|---:|---:|---:|
| 1500 | 1 | 2 |
| 2000 | 2 | 3 |

Impact observé : 2000m, 0s, jour -> attendu 500 FCFA, obtenu 525 FCFA.

**Test qui le démontre**
- 	ests/unit/ANO-tarif.cdc.test.ts
  - ANO tranchesKm 1500 m ...
  - ANO tranchesKm 2000 m ...
  - 'ANO 2000m, 0s, jour -> 500 FCFA ...'

**Sévérité et priorité**
- Sévérité : Majeure (erreur financière)
- Priorité : Haute  
Justification : sur-facturation sur des distances valides (multiples exacts de 500 m après le 1er km).

**Technique qui l’a révélé**  
Tests unitaires paramétrés (valeurs limites / bornes exactes CDC).

**Hypothèse de cause**  
Dans src/domain/tarif.ts, 	ranchesKm utilise Math.floor((distanceM - DISTANCE_INCLUSE_M) / TRANCHE_M) + 1 pour le cas > 1000 m, ce qui ajoute une tranche de trop sur les bornes exactes.

---

### ANO-04 — Détection nuit/jour basée sur l’heure locale au lieu de l’heure de Douala

**Identifiant et titre**  
ANO-04 : estNuit n’utilise pas l’heure de Douala (fuseau) pour appliquer la majoration nuit

**Exigence violée**
- EF-TAR-06 (CDC v1.0) — tarif de nuit selon l’heure de Douala
- ENF-HOR-01 (CDC v1.0) — cohérence horaire / fuseau Douala

**Environnement**
- Projet : BendSkin Go (Groupe 8)
- Branche/commit : lot3 / 740cef5
- Mode : tests unitaires (Vitest), TZ=UTC (vitest.config.ts)
- OS : Windows
- Date de constat : 2026-12-10

**Étapes de reproduction**
1. Exécuter : 
pm run test:ano -- tests/unit/ANO-tarif.cdc.test.ts
2. Observer les cas ANO estNuit ...

Données :
- 2026-11-23T22:00:00+01:00 (22h00 Douala, début nuit, borne incluse)
- 2026-11-24T06:00:00+01:00 (06h00 Douala, fin nuit, borne exclue)

**Résultat attendu / obtenu**  
Oracle (CDC EF-TAR-06) : nuit si heure Douala >= 22h ou < 6h. Tolérance : aucune.

| Instant (ISO) | Heure Douala | Attendu | Obtenu (TZ=UTC) |
|---|---:|---:|---:|
| 2026-11-23T22:00:00+01:00 | 22:00 | 	rue | alse |
| 2026-11-24T06:00:00+01:00 | 06:00 | alse | 	rue |

**Test qui le démontre**
- 	ests/unit/ANO-tarif.cdc.test.ts
  - ANO estNuit '2026-11-23T22:00:00+01:00' ...
  - ANO estNuit '2026-11-24T06:00:00+01:00' ...

**Sévérité et priorité**
- Sévérité : Majeure
- Priorité : Haute  
Justification : la majoration nuit peut être appliquée ou omise au mauvais moment selon le fuseau machine, ce qui fausse le montant.

**Technique qui l’a révélé**  
Tests unitaires paramétrés sur bornes horaires (valeurs limites) avec instants ISO en fuseau Douala (+01:00).

**Hypothèse de cause**  
Dans src/domain/tarif.ts, estNuit utilise heureLocale(d) qui retourne d.getHours() (heure locale du runtime). enDouala(...) existe dans src/domain/temps.ts mais n’est pas utilisé ici.
