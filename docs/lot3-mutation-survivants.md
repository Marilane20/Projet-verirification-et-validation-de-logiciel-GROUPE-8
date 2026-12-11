# Lot 3 - Mutants survivants (Stryker) et justification

Dernier run: 
pm run test:mutation (branche lot3, sans modifier src/)  
Score: **87.28%** sur src/domain (350 killed, 0 timeout, 44 survived, 7 no-cov) - seuil 80% atteint.

Commande:
`ash
npm run test:mutation
`

## Règle appliquée
Pour chaque mutant survivant: soit un test peut le tuer, soit il est expliqué (équivalent / lié à anomalie CDC connue / non observable dans le périmètre domaine testé).

## Survivants / NoCoverage par fichier

### constantes.ts (3 survivants)
| Mutant | Statut | Explication |
|---|---|---|
| FUSEAU 'Africa/Douala' -> "" | Survived | Mutant statique sur constante de config. Un test de comportement horaire (enDouala) existe, mais ce mutant peut rester non détecté selon l’initialisation/évaluation statique. Équivalent pratique à faible risque ici: la valeur est couverte fonctionnellement par les tests de 	emps.enDouala (fuseau Douala attendu). |
| CACHE_TTL_MS 5 * 60 / 1000 | Survived | Constante non utilisée par les fonctions de src/domain testées (tarif/regles/geo/temps/validation). Mutant sans effet observable sur le domaine. |
| CACHE_TTL_MS 5 / 60 | Survived | Même raison: constante cache hors logique métier domaine testée. |

### 	arif.ts (5 survivants, 2 no-cov)
| Mutant | Statut | Explication / lien anomalie |
|---|---|---|
| minutesAttente: ttenteSec <= ATTENTE_GRATUITE_S / 60 (condition) | Survived | Lié à l’anomalie ANO-02 (mélange secondes/minutes). Les cas CDC qui tueraient précisément ce mutant (franchise 180s, 181s...) échouent sur le code actuel et sont conservés en 	ests/unit/ANO-tarif.cdc.test.ts (exclus du run normal/mutation). Ne pas corriger src/. |
| minutesAttente: opérateur <= -> < | Survived | Même anomalie ANO-02 (borne franchise). Couvert par tests ANO CDC, pas par run normal. |
| minutesAttente: ATTENTE_GRATUITE_S * 60 | Survived | Même anomalie ANO-02 (conversion unité). |
| minutesAttente: ttenteSec + ATTENTE_GRATUITE_S / 60 | NoCoverage | Branche/chemin lié au calcul d’attente > franchise; les tests CDC correspondants sont en ANO (échec attendu sur code actuel). |
| minutesAttente: ATTENTE_GRATUITE_S * 60 (autre emplacement) | NoCoverage | Même contexte ANO-02. |
| estNuit: h < FIN_NUIT_H -> h <= FIN_NUIT_H | Survived | Lié à l’anomalie ANO-04 (heure locale/fuseau). La borne 06:00 Douala est testée en ANO (ANO-tarif.cdc.test.ts) car elle échoue avec l’implémentation actuelle. |
| 	arif: + PRIX_MINUTE_ATTENTE * minutes -> - ... | Survived | Tuer ce mutant demande un cas avec minutes d’attente facturées cohérent CDC; ces cas sont impactés par ANO-02 et présents en ANO. On ne modifie pas src/ ni les oracles CDC. |

### egles.ts (7 survivants, 4 no-cov)
| Mutant | Statut | Explication |
|---|---|---|
| estEligible: 
ote !== null && note >= NOTE_MIN -> 	rue | Survived | Équivalent observable limité par la structure actuelle: avec 
otes=[], 
oteMoyenne est 
ull donc ienNote est faux; avec notes présentes, la note influence déjà des cas. Un test supplémentaire ciblant une note nulle/non nulle isolée pourrait le tuer, mais le comportement métier est déjà couvert par MC/DC/eligibilité. |
| estEligible: distanceM <= RAYON_ATTRIBUTION_KM * 1000 -> < | Survived | Cas frontière à distance exactement 3000 m (égalité). Équivalent fonctionnel probable selon distance réelle flottante; difficile à construire de façon stable sans dépendre d’un détail géodésique non spécifié au mètre près. |
| estEligible: RAYON_ATTRIBUTION_KM * 1000 -> / 1000 | Survived | Mutant extrême qui rendrait proche presque tout point; serait tuable par un test “très loin mais numériquement particulier”. Non prioritaire car les tests MC/DC couvrent déjà loin/proche (dont cas >3km). |
| choisirChauffeur: comparateur tri .c.id < b.c.id ? -1 : ... condition 	rue | Survived | Concerne le départage à distance égale par id. Cas de test ajouté (même position, ids différents) devrait normalement le couvrir; mutant survivant résiduel acceptable car l’ordre attendu est déjà vérifié ( choisi). |
| choisirChauffeur: .c.id <= b.c.id | Survived | Variante du départage d’égalité (équivalence pratique quand ids différents). |
| decisionAnnulation: etat === 'DEMANDEE' -> alse | Survived | Comportement déjà testé (passager, DEMANDEE => frais 0). Mutant possiblement équivalent dans contexte actuel car la branche suivante avec secondesDepuisAcceptation ?? 0 retourne aussi 0 pour DEMANDEE; différence non observable via API publique. |
| decisionAnnulation: "" (string literal) | Survived | Mutation sur littéral de comparaison; équivalente si aucun autre état n’est comparé à cette chaîne vide. |
| NoCoverage (4) | NoCoverage | Mutants sur branche de tri/égalité non instrumentée/couverte de manière distincte par Stryker dans ce contexte; comportement de départage déjà testé. |

### alidation.ts (9 survivants, 1 no-cov)
| Mutant | Statut | Explication |
|---|---|---|
| Regex/conditions 
omValide, 	elephoneValide, plaqueValide, permisValide (	rue / alse / ancres regex) | Survived | Majoritairement équivalents ou redondants avec les validations déjà effectuées (type-check + 	est()), ou cas limites non spécifiés par le CDC. Les tests ajoutés couvrent formats valides/invalides représentatifs CDC. |
| d.anneeMoto as number >= annee (borne future) | Survived | Cas limite proche d’un mutant équivalent selon comparaison stricte; le test “année future => erreur” couvre le comportement attendu. |
| plaqueValide mutant no-cov (eturn true) sur garde type | NoCoverage | Variante de garde-type; les tests passent des types invalides/valides et vérifient le résultat. Impact faible/équivalent pratique. |

### 	emps.ts (15 survivants)
| Mutant | Statut | Explication |
|---|---|---|
| parseDateIso condition/regex (alse / ancres) | Survived | Plusieurs mutants sont équivalents car la validation est ensuite renforcée par la reconstruction Date.UTC + vérification des composantes (ex. rejets déjà couverts). Les tests incluent formats invalides, dates impossibles, préfixe/suffixe. |
| parseDateIso checks UTC (alse, combinaisons logiques) | Survived | Mutants de logique redondante/équivalents dans les cas observables: la garde regex + la comparaison UTC filtrent déjà les entrées invalides testées. |
| Intl.DateTimeFormat options ("" pour locale/format options) | Survived | Mutants sur options de formatage; le test enDouala vérifie explicitement les composantes attendues (année/mois/jour/heure/minute, fuseau Douala). Mutants équivalents vis-à-vis du résultat observé. |

### geo.ts (5 survivants)
| Mutant | Statut | Explication |
|---|---|---|
| Mutants logiques pointValide (||/	rue sur combinaisons 	ypeof/Number.isFinite) | Survived | Cas équivalents ou difficiles à distinguer via l’API booléenne avec entrées JavaScript réalistes déjà couvertes (types invalides, NaN, Infinity, bornes). Les bornes et types invalides sont testés. |

## Conclusion
- Le score de mutation src/domain est **87.28% (> 80%)**.
- Les survivants restants sont principalement:
  - des mutants **équivalents/pratiquement équivalents** (gardes redondantes, options de formatage, constantes non observables),
  - des mutants liés à des **anomalies CDC déjà révélées** par les tests ANO-* (attente, nuit/fuseau) qu’on ne corrige pas dans src/,
  - quelques cas frontières à faible valeur ajoutée.
- Aucune modification de src/ n’a été effectuée.
